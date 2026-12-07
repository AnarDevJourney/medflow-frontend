import { ExperimentOutlined } from "@ant-design/icons";
import { Alert, App, Checkbox, Input, InputNumber } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useDraft } from "@lib/drafts";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { deleteFile } from "@features/files";
import { useLabActions, useLabTests } from "../hooks/useLab";
import type { LabOrder } from "../services/labService";
import { flagOf, orderTestName, parameterName, rangeText } from "../utils";
import styles from "./Lab.module.css";
import { LabReportField } from "./LabReportField";
import { HelpHint } from "@features/help";

// The nurse enters the result: a value per parameter (flagged against its
// range while typing) or, for a text-only test, the report. "Outside the
// normal range" follows the values until the nurse changes it.
export function ResultModal({
  order,
  onClose,
}: {
  // null = closed
  order: LabOrder | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const idBase = useId();
  const tests = useLabTests(order !== null);
  const { result } = useLabActions();
  const [values, setValues] = useState<Record<string, number | null>>({});
  const [summary, setSummary] = useState("");
  const [abnormal, setAbnormal] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // the analyser report uploaded in this dialog (dropped again if the
  // dialog closes without saving)
  const [reportId, setReportId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Typed values survive a closed tab or modal (the report file does not:
  // an unsaved upload is deleted on close)
  const draft = useDraft({
    key: order ? `lab-result:${order.id}` : null,
    enabled: order !== null,
    // entered by someone else meanwhile: the draft is dropped
    version: order?.status,
    value: { values, summary, abnormal },
    isEmpty: (v) =>
      !Object.values(v.values).some((x) => x != null) &&
      v.summary.trim().length === 0 &&
      v.abnormal === null,
    onRestore: (v) => {
      setValues(v.values);
      setSummary(v.summary);
      setAbnormal(v.abnormal);
    },
    onDiscard: () => {
      setValues({});
      setSummary("");
      setAbnormal(null);
      setSubmitted(false);
    },
  });

  const params = tests.data?.find((x) => x.code === order?.testCode)?.parameters ?? [];
  const textOnly = tests.data !== undefined && params.length === 0;
  const flags = params.map((p) => flagOf(values[p.code] ?? null, p.refLow, p.refHigh));
  const suggested = flags.some((f) => f !== null);
  const isAbnormal = abnormal ?? suggested;
  const missing = params.filter((p) => values[p.code] == null).map((p) => p.code);
  const dirty =
    Object.values(values).some((v) => v != null) ||
    summary.trim().length > 0 ||
    reportId !== null;

  const dropReport = (id: string) => void deleteFile(id).catch(() => undefined);

  const reset = () => {
    if (reportId && !saved) dropReport(reportId);
    setReportId(null);
    setSaved(false);
    setValues({});
    setSummary("");
    setAbnormal(null);
    setSubmitted(false);
    setError(null);
    result.reset();
  };

  const submit = () => {
    if (!order) return;
    setSubmitted(true);
    setError(null);
    if (missing.length > 0 || (textOnly && !summary.trim())) return;
    result.mutate(
      {
        id: order.id,
        values: params.map((p) => ({ parameterCode: p.code, value: values[p.code]! })),
        resultSummary: summary.trim() || null,
        isAbnormal,
        resultFileId: reportId ?? undefined,
      },
      {
        onSuccess: (order) => {
          setSaved(true);
          draft.clear();
          void message.success(
            t(order.isAbnormal ? "lab.result.savedAbnormal" : "lab.result.saved"),
          );
          onClose();
        },
        onError: (e) => {
          // already entered by someone else, or the order changed meanwhile
          setError(
            isApiError(e, "INVALID_STATUS") ? t("lab.result.changed") : errorMessage(e),
          );
        },
      },
    );
  };

  return (
    <AppModal
      open={order !== null}
      onClose={onClose}
      afterClose={reset}
      title={
        <>
          {t("lab.result.title")}
          <HelpHint id="labResult" />
        </>
      }
      description={
        order
          ? `${orderTestName(order, i18n.language)} · ${order.patientName} (${order.patientMrn})`
          : undefined
      }
      icon={<ExperimentOutlined />}
      size="lg"
      dirty={dirty}
      draft={draft}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      primaryAction={{
        label: t("lab.result.save"),
        loading: result.isPending,
        disabled: tests.isLoading,
      }}
    >
      <div className={styles.form}>
        {order?.clinicalNotes && (
          <p className={styles.notesBox}>
            <span className={styles.label}>{t("lab.clinicalNotes")}</span>
            {order.clinicalNotes}
          </p>
        )}
        {params.length > 0 && (
          <div
            className={styles.paramGrid}
            role="group"
            aria-label={t("lab.result.values")}
          >
            {params.map((p, i) => {
              const id = `${idBase}-${p.code}`;
              const flag = flags[i];
              const invalid = submitted && values[p.code] == null;
              return (
                <div
                  key={p.code}
                  className={styles.paramRow}
                  data-flag={flag ?? undefined}
                >
                  <label htmlFor={id} className={styles.paramLabel}>
                    <span className={styles.paramName}>
                      {parameterName(p, i18n.language)}
                    </span>
                    {parameterName(p, i18n.language).toUpperCase() !== p.code && (
                      <span className={styles.paramCode}>{p.code}</span>
                    )}
                  </label>
                  <InputNumber
                    id={id}
                    value={values[p.code] ?? null}
                    min={0}
                    max={999999}
                    step={1 / 10 ** p.decimals}
                    precision={p.decimals}
                    inputMode="decimal"
                    autoFocus={i === 0}
                    suffix={p.unit ?? undefined}
                    status={invalid ? "error" : undefined}
                    onChange={(v) =>
                      setValues((prev) => ({ ...prev, [p.code]: v ?? null }))
                    }
                    className={styles.paramInput}
                  />
                  <span className={styles.paramRange}>
                    {rangeText(p.refLow, p.refHigh, p.decimals)}
                  </span>
                  <span className={styles.paramFlag} aria-live="polite">
                    {flag && t(`lab.flag.${flag}`)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {submitted && missing.length > 0 && (
          <span className={styles.fieldError} role="alert">
            {t("lab.result.missing", { codes: missing.join(", ") })}
          </span>
        )}
        <label className={styles.field} htmlFor={`${idBase}-summary`}>
          <span className={styles.label}>
            {textOnly ? t("lab.result.report") : t("lab.result.summary")}{" "}
            {!textOnly && <span className={styles.optional}>{t("lab.optional")}</span>}
          </span>
          <Input.TextArea
            id={`${idBase}-summary`}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            maxLength={2000}
            autoSize={{ minRows: textOnly ? 4 : 2, maxRows: 8 }}
            autoFocus={textOnly}
            status={submitted && textOnly && !summary.trim() ? "error" : undefined}
            placeholder={
              textOnly
                ? t("lab.result.reportPlaceholder")
                : t("lab.result.summaryPlaceholder")
            }
          />
          {submitted && textOnly && !summary.trim() && (
            <span className={styles.fieldError}>{t("lab.result.reportRequired")}</span>
          )}
        </label>
        <Checkbox checked={isAbnormal} onChange={(e) => setAbnormal(e.target.checked)}>
          {t("lab.result.abnormal")}
          {abnormal === null && suggested && (
            <span className={styles.hint}> — {t("lab.result.abnormalSuggested")}</span>
          )}
        </Checkbox>
        {order && (
          <LabReportField
            orderId={order.id}
            fileId={reportId}
            onUploaded={(file) => setReportId(file.id)}
            onRemove={() => {
              if (reportId) dropReport(reportId);
              setReportId(null);
            }}
          />
        )}
        {error && <Alert type="error" showIcon title={error} />}
      </div>
    </AppModal>
  );
}
