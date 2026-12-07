import { CheckOutlined, ExperimentOutlined } from "@ant-design/icons";
import { Alert, App, Input, Segmented, Skeleton } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useDraft } from "@lib/drafts";
import { useLabTests } from "@features/lab/hooks/useLab";
import type { LabPriority } from "@features/lab/services/labService";
import { testName } from "@features/lab/utils";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useEncounterActions } from "../hooks/useEncounters";
import styles from "./LabOrders.module.css";

// Ordering tests: pick one or more (grouped by kind), how urgent, and why.
// Tests already in the visit (not cancelled) can't be picked twice.
export function OrderLabModal({
  encounterId,
  taken,
  open,
  onClose,
}: {
  encounterId: string;
  // test codes already ordered in this visit
  taken: string[];
  open: boolean;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const idBase = useId();
  const tests = useLabTests(open);
  const { addLab } = useEncounterActions();
  const [picked, setPicked] = useState<string[]>([]);
  const [priority, setPriority] = useState<LabPriority>("ROUTINE");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Unfinished order survives a closed tab or modal
  const draft = useDraft({
    key: `lab-order:${encounterId}`,
    enabled: open,
    value: { picked, priority, notes },
    isEmpty: (v) => v.picked.length === 0 && v.notes.trim().length === 0,
    onRestore: (v) => {
      // a test ordered meanwhile is not offered twice
      setPicked(v.picked.filter((code) => !taken.includes(code)));
      setPriority(v.priority);
      setNotes(v.notes);
    },
    onDiscard: () => reset(),
  });

  const categories = [...new Set((tests.data ?? []).map((x) => x.category))];
  const toggle = (code: string) =>
    setPicked((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  const reset = () => {
    setPicked([]);
    setPriority("ROUTINE");
    setNotes("");
    setError(null);
    addLab.reset();
  };

  const submit = () => {
    if (picked.length === 0) return;
    setError(null);
    addLab.mutate(
      {
        id: encounterId,
        testCodes: picked,
        priority,
        clinicalNotes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          void message.success(t("lab.order.ordered", { count: picked.length }));
          draft.clear();
          onClose();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  return (
    <AppModal
      open={open}
      onClose={onClose}
      afterClose={reset}
      title={t("lab.order.title")}
      description={t("lab.order.description")}
      icon={<ExperimentOutlined />}
      size="lg"
      dirty={picked.length > 0 || notes.trim().length > 0}
      draft={draft}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      primaryAction={{
        label:
          picked.length > 0
            ? t("lab.order.submitCount", { count: picked.length })
            : t("lab.order.submit"),
        loading: addLab.isPending,
        disabled: picked.length === 0,
      }}
    >
      <div className={styles.form}>
        {tests.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : (
          categories.map((category) => (
            <fieldset key={category} className={styles.group}>
              <legend className={styles.groupTitle}>
                {t(`lab.category.${category}`)}
              </legend>
              <div className={styles.tests}>
                {(tests.data ?? [])
                  .filter((x) => x.category === category)
                  .map((test) => {
                    const isTaken = taken.includes(test.code);
                    const on = picked.includes(test.code);
                    return (
                      <button
                        key={test.code}
                        type="button"
                        className={styles.test}
                        aria-pressed={on}
                        disabled={isTaken}
                        onClick={() => toggle(test.code)}
                      >
                        <span className={styles.check} aria-hidden="true">
                          {(on || isTaken) && <CheckOutlined />}
                        </span>
                        <span className={styles.testText}>
                          <span className={styles.testName}>
                            {testName(test, i18n.language)}
                          </span>
                          <span className={styles.testMeta}>
                            {isTaken
                              ? t("lab.order.alreadyOrdered")
                              : [
                                  t(`lab.sample.${test.sampleType}`),
                                  t("lab.order.turnaround", {
                                    count: test.turnaroundHours,
                                  }),
                                ].join(" · ")}
                          </span>
                        </span>
                      </button>
                    );
                  })}
              </div>
            </fieldset>
          ))
        )}

        <div className={styles.row}>
          <div className={styles.field}>
            <span className={styles.label} id={`${idBase}-priority`}>
              {t("lab.order.priority")}
            </span>
            <Segmented<LabPriority>
              aria-labelledby={`${idBase}-priority`}
              value={priority}
              onChange={setPriority}
              options={[
                { value: "ROUTINE", label: t("lab.priority.ROUTINE") },
                { value: "URGENT", label: t("lab.priority.URGENT") },
              ]}
            />
          </div>
        </div>
        {priority === "URGENT" && (
          <p className={styles.urgentNote}>{t("lab.order.urgentNote")}</p>
        )}

        <label className={styles.field} htmlFor={`${idBase}-notes`}>
          <span className={styles.label}>
            {t("lab.clinicalNotes")}{" "}
            <span className={styles.optional}>{t("lab.optional")}</span>
          </span>
          <Input.TextArea
            id={`${idBase}-notes`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            autoSize={{ minRows: 2, maxRows: 4 }}
            placeholder={t("lab.order.notesPlaceholder")}
          />
        </label>
        {error && <Alert type="error" showIcon title={error} />}
      </div>
    </AppModal>
  );
}
