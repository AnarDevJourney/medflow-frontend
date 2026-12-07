import { CloseOutlined, ContainerOutlined, WarningFilled } from "@ant-design/icons";
import { Alert, App, AutoComplete, Button, Input, InputNumber, Select } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useDraft } from "@lib/drafts";
import type { Allergy } from "@features/patients/services/patientsService";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useEncounterActions } from "../hooks/useEncounters";
import {
  MEDICATION_ROUTES,
  type AllergyMatch,
  type Medication,
  type MedicationRoute,
} from "../services/encountersService";
import {
  catalogueName,
  defaultFrequency,
  FREQUENCY_PRESETS,
  frequencyText,
} from "../utils/medications";
import { AllergyWarningModal } from "./AllergyWarningModal";
import { MedicationSearch } from "./MedicationSearch";
import styles from "./Prescriptions.module.css";

type LineField = "dosage" | "frequency" | "durationDays";

interface Line {
  key: number;
  // the catalogue drug; null = typed by hand
  medication: Medication | null;
  medicationName: string;
  dosage: string;
  frequency: string;
  route: MedicationRoute;
  durationDays: number | null;
  instructions: string;
}

const MAX_LINES = 20;

// Writing a prescription: drugs from the catalogue (defaults filled in) or
// typed by hand, one line each. The server checks them against the
// patient's drug allergies; a match opens the red warning, and only an
// explicit confirmation saves the prescription anyway.
export function PrescriptionModal({
  encounterId,
  allergies,
  open,
  onClose,
}: {
  encounterId: string;
  // the patient's allergies (null while loading or not readable)
  allergies: Allergy[] | null;
  open: boolean;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const { message } = App.useApp();
  const { addRx } = useEncounterActions();
  const idBase = useId();
  const [lines, setLines] = useState<Line[]>([]);
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<AllergyMatch[] | null>(null);
  const [nextKey, setNextKey] = useState(1);
  const drugAllergies = (allergies ?? []).filter((a) => a.category === "DRUG");
  // Unfinished prescription survives a closed tab or modal
  const draft = useDraft({
    key: `prescription:${encounterId}`,
    enabled: open,
    value: { lines, notes, nextKey },
    isEmpty: (v) => v.lines.length === 0 && v.notes.trim().length === 0,
    onRestore: (v) => {
      setLines(v.lines);
      setNotes(v.notes);
      setNextKey(v.nextKey);
    },
    onDiscard: () => reset(),
  });

  const reset = () => {
    setLines([]);
    setNotes("");
    setSubmitted(false);
    setServerErrors({});
    setError(null);
    setWarning(null);
    addRx.reset();
  };
  const close = () => {
    reset();
    onClose();
  };

  const append = (line: Omit<Line, "key">) => {
    setLines((prev) => [...prev, { ...line, key: nextKey }]);
    setNextKey((k) => k + 1);
    setError(null);
  };
  const pick = (m: Medication) =>
    append({
      medication: m,
      medicationName: m.name,
      dosage: m.defaultDosage ?? "",
      frequency: defaultFrequency(t, m.defaultTimesPerDay),
      route: m.defaultRoute,
      durationDays: m.defaultDurationDays,
      instructions: "",
    });
  const typed = (name: string) =>
    append({
      medication: null,
      medicationName: name,
      dosage: "",
      frequency: "",
      route: "ORAL",
      durationDays: null,
      instructions: "",
    });
  const change = (key: number, patch: Partial<Line>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    setServerErrors({});
  };

  // Missing values show after the first save attempt, then update live
  const missing = (line: Line, field: LineField) =>
    field === "durationDays"
      ? line.durationDays === null
      : line[field].trim().length === 0;
  const fieldError = (line: Line, index: number, field: LineField) =>
    serverErrors[`items.${index}.${field}`] ??
    (submitted && missing(line, field)
      ? t(`encounters.prescriptions.required.${field}`)
      : null);
  const complete = lines.every(
    (l) =>
      !missing(l, "dosage") && !missing(l, "frequency") && !missing(l, "durationDays"),
  );

  const send = (acknowledge: boolean) => {
    setError(null);
    setServerErrors({});
    addRx.mutate(
      {
        id: encounterId,
        items: lines.map((l) => ({
          ...(l.medication
            ? { medicationId: l.medication.id }
            : { medicationName: l.medicationName }),
          dosage: l.dosage.trim(),
          frequency: l.frequency.trim(),
          route: l.route,
          durationDays: l.durationDays!,
          instructions: l.instructions.trim() || null,
        })),
        notes: notes.trim() || null,
        ...(acknowledge ? { acknowledgeAllergyWarning: true } : {}),
      },
      {
        onSuccess: () => {
          void message.success(t("encounters.prescriptions.saved"));
          draft.clear();
          close();
        },
        onError: (e) => {
          if (isApiError(e, "ALLERGY_WARNING")) {
            const matches = (e.details as { matches?: AllergyMatch[] } | null)?.matches;
            setWarning(matches ?? []);
            return;
          }
          setWarning(null);
          // items.N.field → under that line's field
          const fields: Record<string, string> = {};
          const details = isApiError(e) ? e.details : null;
          const list = Array.isArray(details)
            ? (details as { field?: string }[])
            : details && typeof details === "object"
              ? [details as { field?: string }]
              : [];
          for (const d of list) {
            if (d.field?.startsWith("items.")) fields[d.field] = errorMessage(e);
          }
          const reason = isApiError(e)
            ? (e.details as { reason?: unknown } | null)?.reason
            : undefined;
          const known =
            typeof reason === "string" &&
            t(`encounters.prescriptions.reasons.${reason}`, "");
          setServerErrors(fields);
          setError(known || errorMessage(e));
        },
      },
    );
  };

  const submit = () => {
    setSubmitted(true);
    if (lines.length === 0 || !complete) return;
    send(false);
  };

  return (
    <>
      <AppModal
        open={open}
        onClose={close}
        title={t("encounters.prescriptions.writeTitle")}
        description={t("encounters.prescriptions.writeDescription")}
        icon={<ContainerOutlined />}
        size={860}
        dirty={lines.length > 0 || notes.trim().length > 0}
        draft={draft}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        primaryAction={{
          label: t("encounters.prescriptions.save"),
          loading: addRx.isPending && !warning,
          disabled: lines.length === 0,
        }}
      >
        <div className={styles.form}>
          {allergies !== null &&
            (drugAllergies.length > 0 ? (
              <div className={styles.allergyStrip} role="note">
                <span className={styles.allergyStripTitle}>
                  <WarningFilled aria-hidden="true" />
                  {t("encounters.prescriptions.drugAllergies")}
                </span>
                <ul className={styles.allergyStripList}>
                  {drugAllergies.map((a) => (
                    <li key={a.id} data-severity={a.severity}>
                      <strong>{a.allergen}</strong>{" "}
                      <span>{t(`clinical.severity.${a.severity}`)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className={styles.noDrugAllergies}>
                {t("encounters.prescriptions.noDrugAllergies")}
              </p>
            ))}

          {lines.length < MAX_LINES && (
            <MedicationSearch
              taken={lines.flatMap((l) => (l.medication ? [l.medication.id] : []))}
              onPick={pick}
              onTyped={typed}
              autoFocus
            />
          )}

          {lines.length === 0 ? (
            <div className={styles.emptyLines}>
              {submitted
                ? t("encounters.prescriptions.addOne")
                : t("encounters.prescriptions.emptyLines")}
            </div>
          ) : (
            <ol className={styles.lines}>
              {lines.map((line, index) => {
                const id = `${idBase}-${line.key}`;
                const name = line.medication
                  ? catalogueName(line.medication, i18n.language)
                  : line.medicationName;
                const errorOf = (field: LineField) => fieldError(line, index, field);
                return (
                  <li key={line.key} className={styles.line}>
                    <div className={styles.lineHead}>
                      <span className={styles.lineNo}>{index + 1}</span>
                      <div className={styles.lineName}>
                        <span className={styles.lineTitle}>{name}</span>
                        {line.medication && name !== line.medication.name && (
                          <span className={styles.lineInn}>{line.medication.name}</span>
                        )}
                        {line.medication ? (
                          <>
                            <span className={styles.tag}>
                              {t(
                                `encounters.prescriptions.forms.${line.medication.form}`,
                              )}
                            </span>
                            <span className={styles.tagMuted}>
                              {t(
                                `encounters.prescriptions.classes.${line.medication.drugClass}`,
                              )}
                            </span>
                          </>
                        ) : (
                          <span
                            className={styles.tagDashed}
                            title={t("encounters.prescriptions.typedHint")}
                          >
                            {t("encounters.prescriptions.typed")}
                          </span>
                        )}
                      </div>
                      <Button
                        type="text"
                        size="small"
                        icon={<CloseOutlined />}
                        aria-label={t("encounters.prescriptions.removeLine", { name })}
                        onClick={() =>
                          setLines((prev) => prev.filter((l) => l.key !== line.key))
                        }
                      />
                    </div>

                    <div className={styles.lineFields}>
                      <label className={styles.lineField} htmlFor={`${id}-dosage`}>
                        <span className={styles.label}>
                          {t("encounters.prescriptions.fields.dosage")}
                        </span>
                        <Input
                          id={`${id}-dosage`}
                          value={line.dosage}
                          maxLength={50}
                          placeholder="500 mg"
                          status={errorOf("dosage") ? "error" : undefined}
                          onChange={(e) => change(line.key, { dosage: e.target.value })}
                        />
                        {errorOf("dosage") && (
                          <span className={styles.fieldError}>{errorOf("dosage")}</span>
                        )}
                      </label>
                      <label className={styles.lineField} htmlFor={`${id}-frequency`}>
                        <span className={styles.label}>
                          {t("encounters.prescriptions.fields.frequency")}
                        </span>
                        <AutoComplete
                          id={`${id}-frequency`}
                          value={line.frequency}
                          maxLength={100}
                          options={FREQUENCY_PRESETS.map((p) => ({
                            value: frequencyText(t, p),
                          }))}
                          status={errorOf("frequency") ? "error" : undefined}
                          onChange={(value: string) =>
                            change(line.key, { frequency: value })
                          }
                          placeholder={frequencyText(t, "3")}
                        />
                        {errorOf("frequency") && (
                          <span className={styles.fieldError}>
                            {errorOf("frequency")}
                          </span>
                        )}
                      </label>
                      <label className={styles.lineField} htmlFor={`${id}-route`}>
                        <span className={styles.label}>
                          {t("encounters.prescriptions.fields.route")}
                        </span>
                        <Select<MedicationRoute>
                          id={`${id}-route`}
                          value={line.route}
                          onChange={(route) => change(line.key, { route })}
                          options={MEDICATION_ROUTES.map((r) => ({
                            value: r,
                            label: t(`encounters.prescriptions.routes.${r}`),
                          }))}
                          popupMatchSelectWidth={false}
                        />
                      </label>
                      <label className={styles.lineField} htmlFor={`${id}-days`}>
                        <span className={styles.label}>
                          {t("encounters.prescriptions.fields.durationDays")}
                        </span>
                        <InputNumber
                          id={`${id}-days`}
                          value={line.durationDays}
                          min={1}
                          max={365}
                          precision={0}
                          inputMode="numeric"
                          suffix={t("encounters.prescriptions.daysSuffix")}
                          status={errorOf("durationDays") ? "error" : undefined}
                          onChange={(v) => change(line.key, { durationDays: v ?? null })}
                          className={styles.days}
                        />
                        {errorOf("durationDays") && (
                          <span className={styles.fieldError}>
                            {errorOf("durationDays")}
                          </span>
                        )}
                      </label>
                    </div>
                    <Input
                      value={line.instructions}
                      maxLength={500}
                      placeholder={t("encounters.prescriptions.instructionsPlaceholder")}
                      aria-label={t("encounters.prescriptions.fields.instructions")}
                      onChange={(e) => change(line.key, { instructions: e.target.value })}
                      variant="filled"
                    />
                  </li>
                );
              })}
            </ol>
          )}

          <label className={styles.notesField} htmlFor={`${idBase}-notes`}>
            <span className={styles.label}>
              {t("encounters.prescriptions.fields.notes")}{" "}
              <span className={styles.optional}>
                {t("encounters.prescriptions.optional")}
              </span>
            </span>
            <Input.TextArea
              id={`${idBase}-notes`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              autoSize={{ minRows: 2, maxRows: 5 }}
              placeholder={t("encounters.prescriptions.notesPlaceholder")}
            />
          </label>
          {error && <Alert type="error" showIcon title={error} />}
        </div>
      </AppModal>

      <AllergyWarningModal
        matches={warning}
        sending={addRx.isPending}
        onBack={() => setWarning(null)}
        onConfirm={() => send(true)}
        nameOf={(name) => {
          const drug = lines.find((l) => l.medication?.name === name)?.medication;
          return drug ? catalogueName(drug, i18n.language) : name;
        }}
      />
    </>
  );
}
