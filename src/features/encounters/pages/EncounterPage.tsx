import {
  PlusOutlined,
  ApartmentOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  LockOutlined,
  MedicineBoxOutlined,
  TagOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  detailStyles,
  HeroFacts,
  InfoCard,
  type HeroFact,
} from "@components/detail-page";
import { UserAvatar } from "@components/ui/UserAvatar";
import { useAppointment } from "@features/appointments/hooks/useAppointments";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { ForbiddenPage } from "@features/errors/pages/ForbiddenPage";
import { NotFoundPage } from "@features/errors/pages/NotFoundPage";
import { AllergyBanner } from "@features/patients/components/clinical/AllergyBanner";
import { usePatient } from "@features/patients/hooks/usePatients";
import { ageOf } from "@features/patients/utils/patient";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDateTime, toClinicTime } from "@lib/dayjs";
import { ConditionStatus } from "@models/enums";
import { PatientFilesCard } from "@features/files";
import { PreviousVisitsCard } from "@features/records/components/PreviousVisitsCard";
import { PATHS, patientPath } from "@router/paths";
import { CloseVisitModal } from "../components/CloseVisitModal";
import { BodyMapCard } from "../components/BodyMapCard";
import { DiagnosesCard } from "../components/DiagnosesCard";
import { LabOrdersCard } from "../components/LabOrdersCard";
import { PrescriptionsCard } from "../components/PrescriptionsCard";
import styles from "../components/Encounter.module.css";
import { EncounterStatusBadge } from "../components/EncounterStatusBadge";
import { VisitNotesCard } from "../components/VisitNotesCard";
import { VitalsCard } from "../components/VitalsCard";
import { useEncounterDraft } from "../hooks/useEncounterDraft";
import { useEncounter, useEncounterActions } from "../hooks/useEncounters";
import { searchIcd10 } from "../services/encountersService";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Ticks every 30 s: "started 12 min ago" stays current
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

// /encounters/:id — one visit (DOC 9.1). The patient's allergies stay on
// top; the doctor writes the notes (saved while typing) and closes the
// visit. Doctors and nurses read it; only its own doctor edits, while open.
export function EncounterPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const location = useLocation();
  const { id = "" } = useParams<{ id: string }>();
  const validId = UUID.test(id);
  const query = useEncounter(validId ? id : undefined);
  const encounter = query.data;
  const me = useCurrentUser().data;
  const can = useCan();
  const patient = usePatient(encounter?.patientId).data;
  const appointment = useAppointment(
    can("appointments.read") ? encounter?.appointmentId : undefined,
  ).data;
  const now = useNow();

  const own = Boolean(encounter && me && encounter.doctorId === me.id);
  const editable = Boolean(
    encounter && encounter.status === "OPEN" && own && can("encounters.manage"),
  );
  // Vitals: the visit's doctor, or a nurse (DOC 4: "own DOCTOR, NURSE")
  const canRecordVitals = Boolean(
    encounter &&
    encounter.status === "OPEN" &&
    can("vitals.record") &&
    (own || !can("encounters.manage")),
  );
  const notes = useEncounterDraft(encounter, editable);
  const { close, addDx } = useEncounterActions();
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const [complaintError, setComplaintError] = useState(false);
  // the condition code being looked up in the ICD-10 list
  const [resolving, setResolving] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;
  const back = (
    <Link to={from ?? PATHS.today} className={detailStyles.back}>
      <ArrowLeftOutlined /> {from ? t("encounters.back") : t("encounters.backToday")}
    </Link>
  );

  if (!validId || isApiError(query.error, "NOT_FOUND")) return <NotFoundPage />;
  if (isApiError(query.error, "FORBIDDEN")) return <ForbiddenPage />;
  if (query.error) {
    return (
      <div className={detailStyles.page}>
        {back}
        <Alert
          type="error"
          showIcon
          title={errorMessage(query.error)}
          action={
            <Button size="small" onClick={() => void query.refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      </div>
    );
  }
  if (!encounter) {
    return (
      <div className={detailStyles.page}>
        {back}
        <div className={detailStyles.card}>
          <Skeleton active avatar={{ size: 72 }} paragraph={{ rows: 3 }} />
        </div>
        <div className={detailStyles.card}>
          <Skeleton active paragraph={{ rows: 6 }} />
        </div>
      </div>
    );
  }

  const hasComplaint = Boolean(notes.draft?.chiefComplaint.trim());
  const hasPrimary = encounter.diagnoses.some((d) => d.type === "PRIMARY");
  // A condition coded by category ("J45") counts as in the visit when one
  // of its codes ("J45.9") is
  const visitCodes = encounter.diagnoses.flatMap((d) =>
    d.icd10Code ? [d.icd10Code] : [],
  );
  const inVisit = (code: string) =>
    visitCodes.some((c) => c === code || c.startsWith(`${code}.`));
  const addCondition = async (code: string, name: string) => {
    // The exact code, or the first one under a category ("J45" → "J45.9")
    setResolving(code);
    let match: string | undefined;
    try {
      const found = await searchIcd10(code);
      // "J45" → the unspecified subcode "J45.9" when there is one
      match = (
        found.find((c) => c.code === code) ??
        found.find((c) => c.code === `${code}.9`) ??
        found.find((c) => c.code.startsWith(`${code}.`))
      )?.code;
    } catch (error) {
      setResolving(null);
      void message.error(errorMessage(error));
      return;
    }
    setResolving(null);
    if (!match) {
      void message.error(t("encounters.conditions.unknownCode", { code }));
      return;
    }
    addDx.mutate(
      { id: encounter.id, icd10Code: match },
      {
        onSuccess: () => void message.success(t("encounters.conditions.added", { name })),
        onError: (error) => void message.error(errorMessage(error)),
      },
    );
  };
  const confirmClose = async () => {
    setCloseError(null);
    if (!(await notes.flush())) {
      setCloseError(t("encounters.notes.notSaved"));
      return;
    }
    close.mutate(encounter.id, {
      onSuccess: () => {
        setClosing(false);
        void message.success(t("encounters.close.closed"));
      },
      onError: (error) => {
        const reason = isApiError(error)
          ? (error.details as { reason?: unknown } | null)?.reason
          : undefined;
        if (reason === "CHIEF_COMPLAINT_REQUIRED") setComplaintError(true);
        setCloseError(
          typeof reason === "string" && t(`encounters.close.reasons.${reason}`, "")
            ? t(`encounters.close.reasons.${reason}`)
            : errorMessage(error),
        );
      },
    });
  };

  const minutes = Math.max(
    0,
    Math.round((now - Date.parse(encounter.startedAt)) / 60_000),
  );
  const facts: HeroFact[] = [
    {
      key: "started",
      icon: <ClockCircleOutlined />,
      label: t("encounters.facts.started"),
      value: toClinicTime(encounter.startedAt).format("HH:mm"),
      sub:
        encounter.status === "OPEN"
          ? t("encounters.facts.minutesAgo", { count: minutes })
          : toClinicTime(encounter.startedAt).format("DD MMM YYYY"),
    },
    {
      key: "doctor",
      icon: <MedicineBoxOutlined />,
      label: t("encounters.facts.doctor"),
      value: encounter.doctorName,
    },
    {
      key: "department",
      icon: <ApartmentOutlined />,
      label: t("encounters.facts.department"),
      value: encounter.departmentName,
    },
    {
      key: "type",
      icon: <TagOutlined />,
      label: t("encounters.facts.type"),
      value: t(`appointments.types.${encounter.appointmentType}`),
    },
  ];
  if (encounter.closedAt) {
    facts.push({
      key: "closed",
      icon: <LockOutlined />,
      label: t("encounters.facts.closed"),
      value: toClinicTime(encounter.closedAt).format("HH:mm"),
      sub: toClinicTime(encounter.closedAt).format("DD MMM YYYY"),
      tone: "success",
    });
  }

  const [first = "", ...rest] = encounter.patientName.split(" ");
  const conditions = (patient?.conditions ?? []).filter(
    (c) => c.status === ConditionStatus.ACTIVE,
  );

  return (
    <div className={detailStyles.page}>
      {back}
      {patient?.allergies && <AllergyBanner allergies={patient.allergies} />}

      <section className={detailStyles.hero}>
        <div className={styles.heroBody} data-status={encounter.status}>
          <UserAvatar firstName={first} lastName={rest.join(" ")} size={64} />
          <div className={styles.heroText}>
            <h1 className={styles.heroName}>{encounter.patientName}</h1>
            <div className={styles.heroMeta}>
              <span className={styles.mrn}>{encounter.patientMrn}</span>
              {patient && (
                <span>
                  {t("patients.years", { count: ageOf(patient.dateOfBirth) })} ·{" "}
                  {t(`patients.gender.${patient.gender}`)}
                </span>
              )}
              <EncounterStatusBadge status={encounter.status} />
            </div>
          </div>
          <div className={styles.heroActions}>
            <Link to={patientPath(encounter.patientId)}>
              <Button icon={<UserOutlined />}>{t("encounters.patientProfile")}</Button>
            </Link>
            {editable && (
              <Button
                type="primary"
                icon={<LockOutlined />}
                data-tour="encounter-close"
                onClick={() => {
                  setCloseError(null);
                  setClosing(true);
                }}
              >
                {t("encounters.close.button")}
              </Button>
            )}
          </div>
        </div>
        <HeroFacts facts={facts} />
      </section>

      {encounter.status === "CLOSED" ? (
        <Alert
          type="success"
          showIcon
          icon={<LockOutlined />}
          title={t("encounters.closedNote", {
            date: formatDateTime(encounter.closedAt!),
          })}
        />
      ) : (
        !editable && (
          <Alert
            type="info"
            showIcon
            title={t(
              canRecordVitals
                ? "encounters.readOnlyVitalsNote"
                : "encounters.readOnlyNote",
              { doctor: encounter.doctorName },
            )}
          />
        )
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <VisitNotesCard
            encounter={encounter}
            editable={editable}
            draft={notes.draft}
            onChange={(field, value) => {
              if (field === "chiefComplaint") setComplaintError(false);
              notes.setField(field, value);
            }}
            saveState={notes.state}
            savedAt={notes.savedAt}
            onRetry={() => void notes.flush()}
            complaintError={complaintError}
          />
          <VitalsCard
            encounterId={encounter.id}
            vitals={encounter.vitals}
            canRecord={canRecordVitals}
          />
          <BodyMapCard
            encounterId={encounter.id}
            findings={encounter.bodyFindings}
            editable={editable}
          />
          <DiagnosesCard
            encounterId={encounter.id}
            diagnoses={encounter.diagnoses}
            editable={editable}
          />
          <PrescriptionsCard
            encounter={encounter}
            patient={patient}
            editable={editable && can("prescriptions.manage")}
          />
          <LabOrdersCard
            encounterId={encounter.id}
            orders={encounter.labOrders}
            editable={editable && can("lab_orders.manage")}
            visitOpen={encounter.status === "OPEN"}
            myId={me?.id}
          />
        </div>

        <aside className={styles.side}>
          {can("records.read") && (
            <PreviousVisitsCard
              patientId={encounter.patientId}
              encounterId={encounter.id}
            />
          )}
          {can(["files.patient_documents", "files.lab_results"]) && (
            <PatientFilesCard patientId={encounter.patientId} />
          )}
          {appointment && (
            <InfoCard icon={<FileTextOutlined />} title={t("encounters.reason.title")}>
              {appointment.reason ? (
                <p className={styles.readText}>{appointment.reason}</p>
              ) : (
                <p className={styles.empty}>{t("encounters.reason.none")}</p>
              )}
              {appointment.notes && (
                <p className={styles.deskNote}>
                  <span className={styles.fieldLabel}>
                    {t("encounters.reason.deskNotes")}
                  </span>
                  {appointment.notes}
                </p>
              )}
              {appointment.checkedInAt && (
                <p className={styles.sideMeta}>
                  {t("encounters.reason.checkedIn", {
                    time: toClinicTime(appointment.checkedInAt).format("HH:mm"),
                    name: appointment.checkedInByName ?? t("history.system"),
                  })}
                </p>
              )}
            </InfoCard>
          )}
          {patient?.conditions && (
            <InfoCard
              icon={<MedicineBoxOutlined />}
              title={t("encounters.conditions.title")}
            >
              {conditions.length === 0 ? (
                <p className={styles.empty}>{t("encounters.conditions.none")}</p>
              ) : (
                <ul className={styles.conditionList}>
                  {conditions.map((c) => (
                    <li key={c.id}>
                      <span className={styles.conditionName}>{c.name}</span>
                      {c.icd10Code && <span className={styles.code}>{c.icd10Code}</span>}
                      {editable && c.icd10Code && !inVisit(c.icd10Code) && (
                        <Button
                          type="text"
                          size="small"
                          icon={<PlusOutlined />}
                          className={styles.conditionAdd}
                          loading={
                            resolving === c.icd10Code ||
                            (addDx.isPending &&
                              addDx.variables !== undefined &&
                              "icd10Code" in addDx.variables &&
                              addDx.variables.icd10Code.split(".")[0] ===
                                c.icd10Code.split(".")[0])
                          }
                          disabled={addDx.isPending || resolving !== null}
                          aria-label={t("encounters.conditions.addFor", { name: c.name })}
                          title={t("encounters.conditions.add")}
                          onClick={() => void addCondition(c.icd10Code!, c.name)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </InfoCard>
          )}
        </aside>
      </div>

      <CloseVisitModal
        open={closing}
        onClose={() => setClosing(false)}
        onConfirm={() => void confirmClose()}
        closing={close.isPending || notes.state === "saving"}
        hasComplaint={hasComplaint}
        hasPrimary={hasPrimary}
        error={closeError}
      />
    </div>
  );
}
