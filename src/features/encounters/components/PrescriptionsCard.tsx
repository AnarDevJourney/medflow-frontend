import {
  ContainerOutlined,
  PlusOutlined,
  PrinterOutlined,
  StopOutlined,
  WarningFilled,
} from "@ant-design/icons";
import { App, Button, Popconfirm, Tooltip } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import type { Patient } from "@features/patients/services/patientsService";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDateTime } from "@lib/dayjs";
import { useEncounterActions } from "../hooks/useEncounters";
import type { Encounter, Prescription } from "../services/encountersService";
import { itemName } from "../utils/medications";
import { PrescriptionModal } from "./PrescriptionModal";
import { PrescriptionPrint } from "./PrescriptionPrint";
import styles from "./Prescriptions.module.css";

// Prescriptions of the visit, newest first. The visit's doctor writes them
// (allergy-checked) and cancels a wrong one while the visit is open; each
// can be printed. Cancelled ones stay listed, crossed out.
export function PrescriptionsCard({
  encounter,
  patient,
  editable,
}: {
  encounter: Encounter;
  patient: Patient | undefined;
  editable: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { cancelRx } = useEncounterActions();
  const [writing, setWriting] = useState(false);
  const [printing, setPrinting] = useState<Prescription | null>(null);
  const stopPrinting = useCallback(() => setPrinting(null), []);
  const list = encounter.prescriptions;
  const active = list.filter((p) => p.status !== "CANCELLED").length;

  const cancel = (p: Prescription) =>
    cancelRx.mutate(
      { id: encounter.id, prescriptionId: p.id },
      {
        onSuccess: () => void message.success(t("encounters.prescriptions.cancelled")),
        onError: (e) => void message.error(errorMessage(e)),
      },
    );

  return (
    <InfoCard
      hint={<HelpHint id="prescriptions" />}
      tour="encounter-prescriptions"
      icon={<ContainerOutlined />}
      title={
        <>
          {t("encounters.prescriptions.title")}
          {active > 0 && <span className={styles.count}>{active}</span>}
        </>
      }
      action={
        editable && (
          <Button size="small" icon={<PlusOutlined />} onClick={() => setWriting(true)}>
            {t("encounters.prescriptions.write")}
          </Button>
        )
      }
    >
      {list.length === 0 ? (
        <p className={styles.empty}>
          {editable
            ? t("encounters.prescriptions.emptyEditable")
            : t("encounters.prescriptions.empty")}
        </p>
      ) : (
        <div className={styles.list}>
          {list.map((p) => {
            const cancelled = p.status === "CANCELLED";
            return (
              <article
                key={p.id}
                className={styles.rx}
                data-cancelled={cancelled || undefined}
                aria-label={t("encounters.prescriptions.ariaLabel", {
                  date: formatDateTime(p.createdAt),
                })}
              >
                <header className={styles.rxHead}>
                  <span className={styles.rxSymbol} aria-hidden="true">
                    Rx
                  </span>
                  <div className={styles.rxMeta}>
                    <span className={styles.rxDate}>{formatDateTime(p.createdAt)}</span>
                    <span className={styles.rxDoctor}>{p.doctorName}</span>
                  </div>
                  <div className={styles.rxBadges}>
                    {cancelled && (
                      <span className={styles.statusCancelled}>
                        <StopOutlined aria-hidden="true" />
                        {t("encounters.prescriptions.status.CANCELLED")}
                      </span>
                    )}
                    {p.allergyWarningAcknowledged && (
                      <Tooltip title={t("encounters.prescriptions.overrideHint")}>
                        <span className={styles.override}>
                          <WarningFilled aria-hidden="true" />
                          {t("encounters.prescriptions.override")}
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  <div className={styles.rxActions}>
                    {!cancelled && (
                      <Tooltip title={t("encounters.prescriptions.printAction")}>
                        <Button
                          type="text"
                          size="small"
                          icon={<PrinterOutlined />}
                          aria-label={t("encounters.prescriptions.printAction")}
                          onClick={() => setPrinting(p)}
                        />
                      </Tooltip>
                    )}
                    {editable && !cancelled && (
                      <Popconfirm
                        title={t("encounters.prescriptions.cancelConfirm")}
                        description={t("encounters.prescriptions.cancelConfirmText")}
                        okText={t("encounters.prescriptions.cancel")}
                        okButtonProps={{ danger: true }}
                        cancelText={t("common.close")}
                        onConfirm={() => cancel(p)}
                      >
                        <Tooltip title={t("encounters.prescriptions.cancel")}>
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<StopOutlined />}
                            loading={
                              cancelRx.isPending &&
                              cancelRx.variables?.prescriptionId === p.id
                            }
                            aria-label={t("encounters.prescriptions.cancel")}
                          />
                        </Tooltip>
                      </Popconfirm>
                    )}
                  </div>
                </header>

                <ol className={styles.rxItems}>
                  {p.items.map((item) => {
                    const name = itemName(item, i18n.language);
                    return (
                      <li key={item.id} className={styles.rxItem}>
                        <div className={styles.rxItemHead}>
                          <span className={styles.rxDrug}>{name}</span>
                          {name !== item.medicationName && (
                            <span className={styles.lineInn}>{item.medicationName}</span>
                          )}
                          {item.form && (
                            <span className={styles.tag}>
                              {t(`encounters.prescriptions.forms.${item.form}`)}
                            </span>
                          )}
                        </div>
                        <div className={styles.rxHow}>
                          <span className={styles.num}>{item.dosage}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.frequency}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t(`encounters.prescriptions.routes.${item.route}`)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={styles.num}>
                            {t("encounters.prescriptions.days", {
                              count: item.durationDays,
                            })}
                          </span>
                        </div>
                        {item.instructions && (
                          <p className={styles.rxInstructions}>{item.instructions}</p>
                        )}
                      </li>
                    );
                  })}
                </ol>
                {p.notes && <p className={styles.rxNotes}>{p.notes}</p>}
              </article>
            );
          })}
        </div>
      )}

      {editable && (
        <PrescriptionModal
          encounterId={encounter.id}
          allergies={patient?.allergies ?? null}
          open={writing}
          onClose={() => setWriting(false)}
        />
      )}
      {printing && (
        <PrescriptionPrint
          encounter={encounter}
          patient={patient}
          prescription={printing}
          onDone={stopPrinting}
        />
      )}
    </InfoCard>
  );
}
