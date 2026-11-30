import { CloseOutlined, DownloadOutlined } from "@ant-design/icons";
import { App, Button, Skeleton, Tooltip } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useDownloadFile, useFile } from "../hooks/useFiles";
import { formatBytes } from "../utils/fileRules";
import { FilePreviewModal } from "./FilePreviewModal";
import { FileTypeIcon } from "./FileTypeIcon";
import styles from "./Files.module.css";

// One file linked by id (a lab report, …) as a compact chip: click to
// preview, download button, optional remove. A deleted file or one the user
// may not open shows a quiet "not available" line instead.
export function AttachedFile({
  fileId,
  label,
  onRemove,
  removing,
}: {
  fileId: string;
  // small caption above the name, e.g. "Analyser report"
  label?: string;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const file = useFile(fileId);
  const download = useDownloadFile();
  const [open, setOpen] = useState(false);

  if (file.isPending)
    return <Skeleton.Input active size="small" className={styles.chipSkeleton} />;
  if (!file.data) {
    return <span className={styles.chipMissing}>{t("files.attached.unavailable")}</span>;
  }
  const f = file.data;
  const onDownload = () =>
    download(f.id).catch((error: unknown) => message.error(errorMessage(error)));

  return (
    <>
      <span className={styles.chip}>
        <button
          type="button"
          className={styles.chipMain}
          onClick={() => setOpen(true)}
          aria-label={t("files.actions.previewName", { name: f.originalName })}
        >
          <FileTypeIcon mimeType={f.mimeType} size="sm" />
          <span className={styles.chipText}>
            {label && <span className={styles.chipLabel}>{label}</span>}
            <span className={styles.fileName} title={f.originalName}>
              {f.originalName}
            </span>
          </span>
          <span className={styles.chipSize}>
            {formatBytes(f.sizeBytes, i18n.language)}
          </span>
        </button>
        <Tooltip title={t("files.actions.download")}>
          <Button
            type="text"
            size="small"
            icon={<DownloadOutlined />}
            onClick={onDownload}
            aria-label={t("files.actions.download")}
          />
        </Tooltip>
        {onRemove && (
          <Tooltip title={t("files.attached.remove")}>
            <Button
              type="text"
              size="small"
              icon={<CloseOutlined />}
              loading={removing}
              onClick={onRemove}
              aria-label={t("files.attached.remove")}
            />
          </Tooltip>
        )}
      </span>
      <FilePreviewModal
        files={[f]}
        index={open ? 0 : null}
        onIndexChange={() => undefined}
        onClose={() => setOpen(false)}
        onDownload={() => void onDownload()}
      />
    </>
  );
}
