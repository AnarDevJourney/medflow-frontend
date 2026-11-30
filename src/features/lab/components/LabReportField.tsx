import { useTranslation } from "react-i18next";
import { AttachedFile, FileUploader, type FileItem } from "@features/files";
import styles from "./Lab.module.css";

// The analyser report of one lab order: the attached file (preview /
// download / remove) or a one-file uploader (PDF or image of the
// analyser's printout, category LAB_RESULT, owner = the order)
export function LabReportField({
  orderId,
  fileId,
  onUploaded,
  onRemove,
  removing,
  disabled,
}: {
  orderId: string;
  fileId: string | null;
  onUploaded: (file: FileItem) => void;
  onRemove?: () => void;
  removing?: boolean;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.field}>
      <span className={styles.label}>
        {t("lab.report.title")}{" "}
        <span className={styles.optional}>{t("lab.optional")}</span>
      </span>
      {fileId ? (
        <AttachedFile fileId={fileId} onRemove={onRemove} removing={removing} />
      ) : (
        <FileUploader
          key={orderId}
          category="LAB_RESULT"
          ownerId={orderId}
          multiple={false}
          compact
          disabled={disabled}
          title={t("lab.report.drop")}
          onUploaded={onUploaded}
        />
      )}
    </div>
  );
}
