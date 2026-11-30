import {
  CheckCircleFilled,
  CloseOutlined,
  CloudUploadOutlined,
  ExclamationCircleFilled,
  ReloadOutlined,
} from "@ant-design/icons";
import { Button, Progress, Tooltip } from "antd";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { isActive, useFileUpload, type UploadItem } from "../hooks/useFileUpload";
import type { FileCategory, FileItem } from "../services/filesService";
import {
  acceptFor,
  CATEGORY_RULES,
  formatBytes,
  mimeOf,
  typeLabels,
} from "../utils/fileRules";
import { FileTypeIcon } from "./FileTypeIcon";
import styles from "./Files.module.css";

export interface FileUploaderProps {
  category: FileCategory;
  // patientId (documents), labOrderId (lab results), own userId (avatar)
  ownerId: string | null;
  multiple?: boolean;
  // Sent with every file of this uploader (e.g. "Referral letter")
  description?: string;
  disabled?: boolean;
  // Smaller drop area (inside cards and modals)
  compact?: boolean;
  // Title / hint override; defaults explain types and size
  title?: string;
  hint?: string;
  onUploaded?: (file: FileItem) => void;
  // Called whenever transfers start / end (e.g. to block closing a modal)
  onBusyChange?: (busy: boolean) => void;
}

// The one upload control of the app: drop or pick files, each goes straight
// to the storage with its own progress bar, can be cancelled while it runs
// and retried when it fails. Permission, type, size and owner are checked
// by file-service before the transfer and the real type after it.
export function FileUploader({
  category,
  ownerId,
  multiple = true,
  description,
  disabled,
  compact,
  title,
  hint,
  onUploaded,
  onBusyChange,
}: FileUploaderProps) {
  const { t, i18n } = useTranslation();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const upload = useFileUpload({ category, ownerId, description, onUploaded });
  const off = disabled || !ownerId;

  const busyRef = useRef(onBusyChange);
  useEffect(() => {
    busyRef.current = onBusyChange;
  });
  useEffect(() => {
    busyRef.current?.(upload.busy);
  }, [upload.busy]);

  const take = (list: FileList | null) => {
    if (!list || list.length === 0 || off) return;
    const files = Array.from(list);
    upload.add(multiple ? files : files.slice(0, 1));
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    take(event.dataTransfer.files);
  };
  const onDragEnter = (event: DragEvent) => {
    event.preventDefault();
    if (off) return;
    dragDepth.current++;
    setDragging(true);
  };
  const onDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  const rule = CATEGORY_RULES[category];
  const finished = upload.items.filter((it) => !isActive(it)).length;

  return (
    <div className={styles.uploader}>
      <div
        role="button"
        tabIndex={off ? -1 : 0}
        aria-disabled={off}
        aria-describedby={`${inputId}-hint`}
        className={[
          styles.dropzone,
          compact && styles.dropzoneCompact,
          dragging && styles.dragging,
          off && styles.disabled,
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={() => !off && inputRef.current?.click()}
        onKeyDown={onKeyDown}
        onDragEnter={onDragEnter}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <span className={styles.dropIcon} aria-hidden="true">
          <CloudUploadOutlined />
        </span>
        <span className={styles.dropText}>
          <span className={styles.dropTitle}>
            {dragging
              ? t("files.uploader.release")
              : (title ??
                (multiple ? t("files.uploader.title") : t("files.uploader.titleOne")))}
          </span>
          <span id={`${inputId}-hint`} className={styles.dropHint}>
            {hint ??
              t("files.uploader.hint", {
                types: typeLabels(category),
                max: formatBytes(rule.maxBytes, i18n.language),
              })}
          </span>
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={acceptFor(category)}
          multiple={multiple}
          disabled={off}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = ""; // the same file can be picked again
          }}
        />
      </div>

      {upload.items.length > 0 && (
        <div className={styles.queue} aria-live="polite">
          {upload.items.map((item) => (
            <UploadRow
              key={item.key}
              item={item}
              onCancel={() => upload.cancel(item.key)}
              onRetry={() => upload.retry(item.key)}
              onDismiss={() => upload.dismiss(item.key)}
            />
          ))}
          {finished > 1 && (
            <Button
              type="link"
              size="small"
              className={styles.clearDone}
              onClick={upload.clearFinished}
            >
              {t("files.uploader.clear")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function UploadRow({
  item,
  onCancel,
  onRetry,
  onDismiss,
}: {
  item: UploadItem;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const { t, i18n } = useTranslation();
  const size = formatBytes(item.file.size, i18n.language);
  const active = isActive(item);

  const statusText =
    item.status === "uploading"
      ? t("files.status.uploading", { percent: item.progress })
      : item.status === "error"
        ? item.error
        : t(`files.status.${item.status}`);

  return (
    <div
      className={[
        styles.uploadRow,
        item.status === "error" && styles.rowError,
        item.status === "cancelled" && styles.rowCancelled,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <FileTypeIcon mimeType={mimeOf(item.file)} />
      <div className={styles.uploadBody}>
        <div className={styles.uploadTop}>
          <span className={styles.fileName} title={item.file.name}>
            {item.file.name}
          </span>
          <span className={styles.uploadState}>
            {item.status === "done" && <CheckCircleFilled className={styles.okIcon} />}
            {item.status === "error" && (
              <ExclamationCircleFilled className={styles.errIcon} />
            )}
          </span>
        </div>
        <div className={styles.uploadMeta}>
          <span>{size}</span>
          <span aria-hidden="true">·</span>
          <span className={item.status === "error" ? styles.errText : undefined}>
            {statusText}
          </span>
        </div>
        {(active || item.status === "done") && (
          <Progress
            className={styles.progress}
            percent={item.status === "preparing" ? 0 : item.progress}
            size="small"
            showInfo={false}
            status={item.status === "done" ? "success" : "active"}
            aria-label={t("files.uploader.progress", { name: item.file.name })}
          />
        )}
      </div>
      <div className={styles.rowActions}>
        {active && item.status !== "verifying" && (
          <Tooltip title={t("files.uploader.cancel")}>
            <Button
              type="text"
              size="small"
              icon={<CloseOutlined />}
              onClick={onCancel}
              aria-label={t("files.uploader.cancel")}
            />
          </Tooltip>
        )}
        {item.status === "error" && item.retryable && (
          <Tooltip title={t("files.uploader.retry")}>
            <Button
              type="text"
              size="small"
              icon={<ReloadOutlined />}
              onClick={onRetry}
              aria-label={t("files.uploader.retry")}
            />
          </Tooltip>
        )}
        {!active && (
          <Tooltip title={t("files.uploader.dismiss")}>
            <Button
              type="text"
              size="small"
              icon={<CloseOutlined />}
              onClick={onDismiss}
              aria-label={t("files.uploader.dismiss")}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
}
