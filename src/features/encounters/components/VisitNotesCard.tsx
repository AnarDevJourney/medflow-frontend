import {
  CheckOutlined,
  CloudSyncOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { Button, Input, InputNumber } from "antd";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import { toClinicTime } from "@lib/dayjs";
import type { NotesDraft, SaveState } from "../hooks/useEncounterDraft";
import type { Encounter } from "../services/encountersService";
import styles from "./Encounter.module.css";

const MAX = 5000;
const FOLLOW_UP_PRESETS = [7, 14, 30, 90];

// The doctor's notes of the visit. Editable: text areas saved while typing
// (status in the header). Read-only (closed, or not the viewer's visit):
// the saved text.
export function VisitNotesCard({
  encounter,
  editable,
  draft,
  onChange,
  saveState,
  savedAt,
  onRetry,
  complaintError,
}: {
  encounter: Encounter;
  editable: boolean;
  draft: NotesDraft | null;
  onChange: <K extends keyof NotesDraft>(field: K, value: NotesDraft[K]) => void;
  saveState: SaveState;
  savedAt: Date | null;
  onRetry: () => void;
  complaintError: boolean;
}) {
  const { t } = useTranslation();
  const ids = { complaint: useId(), exam: useId(), plan: useId(), follow: useId() };

  const status = editable && (
    <span className={styles.saveState} data-state={saveState} aria-live="polite">
      {saveState === "saving" && (
        <>
          <CloudSyncOutlined aria-hidden="true" /> {t("encounters.notes.saving")}
        </>
      )}
      {saveState === "saved" && savedAt && (
        <>
          <CheckOutlined aria-hidden="true" />{" "}
          {t("encounters.notes.savedAt", { time: toClinicTime(savedAt).format("HH:mm") })}
        </>
      )}
      {saveState === "error" && (
        <>
          <ExclamationCircleOutlined aria-hidden="true" />{" "}
          {t("encounters.notes.notSaved")}
          <Button size="small" type="link" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        </>
      )}
      {saveState === "idle" && t("encounters.notes.autosave")}
    </span>
  );

  if (!editable || !draft) {
    const block = (label: string, value: ReactNode) => (
      <div className={styles.readField}>
        <h3 className={styles.fieldLabel}>{label}</h3>
        {value ? (
          <p className={styles.readText}>{value}</p>
        ) : (
          <p className={styles.empty}>{t("encounters.notes.notRecorded")}</p>
        )}
      </div>
    );
    return (
      <InfoCard
        hint={<HelpHint id="visitNotes" />}
        tour="encounter-notes"
        icon={<EditOutlined />}
        title={t("encounters.notes.title")}
      >
        <div className={styles.fields}>
          {block(t("encounters.notes.chiefComplaint"), encounter.chiefComplaint)}
          {block(t("encounters.notes.examination"), encounter.examinationNotes)}
          {block(t("encounters.notes.plan"), encounter.treatmentPlan)}
          {block(
            t("encounters.notes.followUp"),
            encounter.followUpInDays &&
              t("encounters.notes.followUpIn", { count: encounter.followUpInDays }),
          )}
        </div>
      </InfoCard>
    );
  }

  return (
    <InfoCard
      hint={<HelpHint id="visitNotes" />}
      tour="encounter-notes"
      icon={<EditOutlined />}
      title={t("encounters.notes.title")}
      action={status}
    >
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor={ids.complaint} className={styles.fieldLabel}>
            {t("encounters.notes.chiefComplaint")}
            <span className={styles.required}>{t("encounters.notes.required")}</span>
          </label>
          <Input.TextArea
            id={ids.complaint}
            value={draft.chiefComplaint}
            onChange={(e) => onChange("chiefComplaint", e.target.value)}
            placeholder={t("encounters.notes.chiefComplaintHint")}
            autoSize={{ minRows: 2, maxRows: 8 }}
            maxLength={MAX}
            status={complaintError ? "error" : undefined}
            aria-invalid={complaintError || undefined}
          />
          {complaintError && (
            <span className={styles.fieldError} role="alert">
              {t("encounters.close.reasons.CHIEF_COMPLAINT_REQUIRED")}
            </span>
          )}
        </div>
        <div className={styles.field}>
          <label htmlFor={ids.exam} className={styles.fieldLabel}>
            {t("encounters.notes.examination")}
          </label>
          <Input.TextArea
            id={ids.exam}
            value={draft.examinationNotes}
            onChange={(e) => onChange("examinationNotes", e.target.value)}
            placeholder={t("encounters.notes.examinationHint")}
            autoSize={{ minRows: 4, maxRows: 16 }}
            maxLength={MAX}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={ids.plan} className={styles.fieldLabel}>
            {t("encounters.notes.plan")}
          </label>
          <Input.TextArea
            id={ids.plan}
            value={draft.treatmentPlan}
            onChange={(e) => onChange("treatmentPlan", e.target.value)}
            placeholder={t("encounters.notes.planHint")}
            autoSize={{ minRows: 3, maxRows: 12 }}
            maxLength={MAX}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={ids.follow} className={styles.fieldLabel}>
            {t("encounters.notes.followUp")}
          </label>
          <div className={styles.followUp}>
            <InputNumber
              id={ids.follow}
              min={1}
              max={365}
              precision={0}
              value={draft.followUpInDays}
              onChange={(value) => onChange("followUpInDays", value ?? null)}
              suffix={t("encounters.notes.days")}
              placeholder={t("encounters.notes.noFollowUp")}
              className={styles.followUpInput}
            />
            <div
              className={styles.presets}
              role="group"
              aria-label={t("encounters.notes.followUp")}
            >
              {FOLLOW_UP_PRESETS.map((days) => (
                <button
                  key={days}
                  type="button"
                  className={styles.preset}
                  aria-pressed={draft.followUpInDays === days}
                  onClick={() =>
                    onChange(
                      "followUpInDays",
                      draft.followUpInDays === days ? null : days,
                    )
                  }
                >
                  {t(`encounters.notes.presets.${days}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </InfoCard>
  );
}
