import { EditOutlined } from "@ant-design/icons";
import { Alert, Button, Input } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useEncounterActions } from "../hooks/useEncounters";
import type { Diagnosis } from "../services/encountersService";
import { diagnosisText, icdName } from "../utils/icd10";
import styles from "./Diagnoses.module.css";

// The doctor's wording of a diagnosis (starts as the ICD-10 title) and a
// short note. The code itself does not change — remove and add instead.
export function EditDiagnosisModal({
  encounterId,
  diagnosis,
  onClose,
}: {
  encounterId: string;
  diagnosis: Diagnosis | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const { updateDx } = useEncounterActions();
  const [shown, setShown] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const ids = { description: useId(), notes: useId() };

  // Fresh values each time a diagnosis is opened
  if (diagnosis && shown !== diagnosis.id) {
    setShown(diagnosis.id);
    setDescription(diagnosisText(diagnosis, i18n.language).main);
    setNotes(diagnosis.notes ?? "");
    updateDx.reset();
  }
  if (!diagnosis && shown !== null) setShown(null);

  // The code's name in the viewer's language (null for an uncoded one)
  const icdLocal =
    diagnosis?.icd10TitleEn != null
      ? icdName(
          {
            titleEn: diagnosis.icd10TitleEn,
            titleAz: diagnosis.icd10TitleAz,
            titleRu: diagnosis.icd10TitleRu,
          },
          i18n.language,
        )
      : null;
  const start = diagnosis ? diagnosisText(diagnosis, i18n.language).main : "";
  const blank = description.trim() === "";
  const dirty = Boolean(
    diagnosis &&
    (description.trim() !== start || (notes.trim() || null) !== diagnosis.notes),
  );

  const save = () => {
    if (!diagnosis || blank) return;
    if (!dirty) return onClose();
    updateDx.mutate(
      {
        id: encounterId,
        diagnosisId: diagnosis.id,
        // unchanged → not sent; back to the code's name → the official
        // title (so every viewer sees it in their language again)
        description:
          description.trim() === start
            ? undefined
            : description.trim() === icdLocal
              ? diagnosis.icd10TitleEn!
              : description.trim(),
        notes: notes.trim() || null,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <AppModal
      open={Boolean(diagnosis)}
      onClose={onClose}
      title={
        diagnosis?.icd10Code
          ? t("encounters.diagnoses.editTitle", { code: diagnosis.icd10Code })
          : t("encounters.diagnoses.editUncodedTitle")
      }
      description={icdLocal ?? t("encounters.diagnoses.uncodedHint")}
      icon={<EditOutlined />}
      dirty={dirty}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      primaryAction={{
        label: t("common.save"),
        loading: updateDx.isPending,
        disabled: blank,
      }}
    >
      <div className={styles.editForm}>
        <div className={styles.editField}>
          <label htmlFor={ids.description} className={styles.editLabel}>
            {t("encounters.diagnoses.wording")}
          </label>
          <Input
            id={ids.description}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={255}
            status={blank ? "error" : undefined}
            aria-invalid={blank || undefined}
          />
          {icdLocal && description.trim() !== icdLocal && (
            <Button
              type="link"
              size="small"
              className={styles.resetLink}
              onClick={() => setDescription(icdLocal)}
            >
              {t("encounters.diagnoses.useIcdTitle")}
            </Button>
          )}
        </div>
        <div className={styles.editField}>
          <label htmlFor={ids.notes} className={styles.editLabel}>
            {t("encounters.diagnoses.notes")}
          </label>
          <Input.TextArea
            id={ids.notes}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            autoSize={{ minRows: 2, maxRows: 6 }}
            placeholder={t("encounters.diagnoses.notesHint")}
          />
        </div>
        {updateDx.error && (
          <Alert type="error" showIcon title={errorMessage(updateDx.error)} />
        )}
      </div>
    </AppModal>
  );
}
