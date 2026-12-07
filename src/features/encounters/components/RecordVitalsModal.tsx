import { HeartOutlined } from "@ant-design/icons";
import { Alert, InputNumber } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useDraft } from "@lib/drafts";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useEncounterActions } from "../hooks/useEncounters";
import {
  VITAL_KEYS,
  type VitalKey,
  type VitalValues,
} from "../services/encountersService";
import { bmiCategory, bmiOf, levelOf } from "../utils/vitals";
import styles from "./Vitals.module.css";

// Input limits = the server's (typos are rejected, unusual values flagged)
const LIMITS: Record<
  VitalKey,
  { min: number; max: number; precision: number; step?: number }
> = {
  temperatureC: { min: 30, max: 45, precision: 1, step: 0.1 },
  systolicBp: { min: 50, max: 300, precision: 0 },
  diastolicBp: { min: 20, max: 200, precision: 0 },
  heartRate: { min: 20, max: 250, precision: 0 },
  respiratoryRate: { min: 4, max: 80, precision: 0 },
  oxygenSaturation: { min: 50, max: 100, precision: 0 },
  weightKg: { min: 0.5, max: 400, precision: 1, step: 0.1 },
  heightCm: { min: 30, max: 250, precision: 0 },
};

const UNITS: Record<VitalKey, string> = {
  temperatureC: "°C",
  systolicBp: "mmHg",
  diastolicBp: "mmHg",
  heartRate: "/min",
  respiratoryRate: "/min",
  oxygenSaturation: "%",
  weightKg: "kg",
  heightCm: "cm",
};

const LAYOUT: VitalKey[][] = [
  ["systolicBp", "diastolicBp"],
  ["heartRate", "temperatureC"],
  ["oxygenSaturation", "respiratoryRate"],
  ["weightKg", "heightCm"],
];

// One set of measurements. Values outside the normal range are flagged as
// they are typed; BMI is shown from weight and height.
export function RecordVitalsModal({
  encounterId,
  open,
  onClose,
}: {
  encounterId: string;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { vitals } = useEncounterActions();
  const [values, setValues] = useState<VitalValues>({});
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<VitalKey | null>(null);
  const idBase = useId();
  // Typed measurements survive a closed tab or modal
  const draft = useDraft({
    key: `vitals:${encounterId}`,
    enabled: open,
    value: values,
    isEmpty: (v) => Object.keys(v).length === 0,
    onRestore: setValues,
    onDiscard: () => setValues({}),
  });

  const filled = VITAL_KEYS.some((k) => values[k] !== undefined);
  const bpWrong =
    values.systolicBp !== undefined &&
    values.diastolicBp !== undefined &&
    values.systolicBp <= values.diastolicBp;
  const bmi = bmiOf(values.weightKg, values.heightCm);

  const close = () => {
    setValues({});
    setError(null);
    setFieldError(null);
    vitals.reset();
    onClose();
  };

  const submit = () => {
    setError(null);
    setFieldError(null);
    if (!filled || bpWrong) return;
    vitals.mutate(
      { id: encounterId, values },
      {
        onSuccess: () => {
          draft.clear();
          close();
        },
        onError: (e) => {
          const field = isApiError(e)
            ? (e.details as { field?: unknown } | null)?.field
            : undefined;
          if (
            typeof field === "string" &&
            (VITAL_KEYS as readonly string[]).includes(field)
          ) {
            setFieldError(field as VitalKey);
          }
          setError(errorMessage(e));
        },
      },
    );
  };

  const field = (key: VitalKey) => {
    const value = values[key] ?? null;
    const level = levelOf(key, value);
    const invalid = fieldError === key || (key === "diastolicBp" && bpWrong);
    const id = `${idBase}-${key}`;
    return (
      <div key={key} className={styles.formField}>
        <label htmlFor={id} className={styles.formLabel}>
          {t(`encounters.vitals.fields.${key}`)}
        </label>
        <InputNumber
          id={id}
          {...LIMITS[key]}
          value={value}
          onChange={(v) => {
            setFieldError(null);
            setValues((prev) => {
              const next = { ...prev };
              if (v === null || v === undefined) delete next[key];
              else next[key] = v;
              return next;
            });
          }}
          suffix={UNITS[key]}
          status={invalid ? "error" : level === "danger" ? "warning" : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={level && level !== "normal" ? `${id}-hint` : undefined}
          className={styles.formInput}
          inputMode={LIMITS[key].precision ? "decimal" : "numeric"}
        />
        {level && level !== "normal" && !invalid && (
          <span id={`${id}-hint`} className={styles.formHint} data-level={level}>
            {t(`encounters.vitals.level.${level}`)}
          </span>
        )}
        {key === "diastolicBp" && bpWrong && (
          <span className={styles.formError} role="alert">
            {t("encounters.vitals.bpOrder")}
          </span>
        )}
      </div>
    );
  };

  return (
    <AppModal
      open={open}
      onClose={close}
      title={t("encounters.vitals.recordTitle")}
      description={t("encounters.vitals.recordDescription")}
      icon={<HeartOutlined />}
      size="md"
      dirty={filled}
      draft={draft}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      primaryAction={{
        label: t("common.save"),
        loading: vitals.isPending,
        disabled: !filled || bpWrong,
      }}
    >
      <div className={styles.form}>
        {LAYOUT.map((row) => (
          <div key={row.join()} className={styles.formRow}>
            {row.map(field)}
          </div>
        ))}
        <div className={styles.bmiPreview} aria-live="polite">
          <span className={styles.formLabel}>{t("encounters.vitals.fields.bmi")}</span>
          {bmi === null ? (
            <span className={styles.muted}>{t("encounters.vitals.bmiHint")}</span>
          ) : (
            <span className={styles.bmiValue} data-level={levelOf("bmi", bmi)}>
              {bmi.toLocaleString()}{" "}
              <span className={styles.bmiCategory}>
                {t(`encounters.vitals.bmi.${bmiCategory(bmi)}`)}
              </span>
            </span>
          )}
        </div>
        {error && <Alert type="error" showIcon title={error} />}
      </div>
    </AppModal>
  );
}
