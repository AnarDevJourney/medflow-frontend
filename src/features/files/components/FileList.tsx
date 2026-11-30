import {
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  PaperClipOutlined,
} from "@ant-design/icons";
import { App, Button, Pagination, Skeleton, Tooltip } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@components/ui/EmptyState";
import { formatDateTime } from "@lib/dayjs";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useDeleteFile, useDownloadFile, useFiles } from "../hooks/useFiles";
import type { FileItem, FileQuery } from "../services/filesService";
import { formatBytes } from "../utils/fileRules";
import { FilePreviewModal } from "./FilePreviewModal";
import { FileThumb } from "./FileThumb";
import styles from "./Files.module.css";

export interface FileListProps {
  // Whose files: { ownerType, ownerId } or { patientId } (+ category)
  query: Omit<FileQuery, "page" | "limit">;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  // e.g. an upload button in the empty state
  emptyAction?: React.ReactNode;
  // grid of cards (pages) or one column (side panels)
  layout?: "grid" | "list";
  // tag lab-result files in a mixed list
  showCategory?: boolean;
  // smaller empty state (side panels)
  compactEmpty?: boolean;
}

// Files of one owner as cards: thumbnail, name, size · who · when, and
// preview / download / delete. Paged on the server, newest first.
export function FileList({
  query,
  pageSize = 12,
  emptyTitle,
  emptyDescription,
  emptyAction,
  layout = "grid",
  showCategory,
  compactEmpty,
}: FileListProps) {
  const { t, i18n } = useTranslation();
  const { modal, message } = App.useApp();
  const errorMessage = useErrorMessage();
  const [page, setPage] = useState(1);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const files = useFiles({ ...query, page, limit: pageSize });
  const remove = useDeleteFile();
  const download = useDownloadFile();
  const items = files.data?.items ?? [];

  const onDownload = (file: FileItem) => {
    download(file.id).catch((error: unknown) => message.error(errorMessage(error)));
  };

  const onDelete = (file: FileItem) => {
    modal.confirm({
      title: t("files.delete.title"),
      content: t("files.delete.text", { name: file.originalName }),
      okText: t("files.delete.confirm"),
      okButtonProps: { danger: true },
      cancelText: t("common.cancel"),
      onOk: () =>
        remove.mutateAsync(file.id).then(
          () => {
            message.success(t("files.delete.done"));
            setPreviewIndex(null);
          },
          (error: unknown) => {
            message.error(errorMessage(error));
          },
        ),
    });
  };

  if (files.isPending) {
    return (
      <div className={layout === "list" ? styles.list : styles.grid}>
        {Array.from({ length: layout === "list" ? 2 : 3 }, (_, i) => (
          <div key={i} className={styles.card}>
            <Skeleton.Node active className={styles.thumbSkeleton} />
            <Skeleton
              active
              title={false}
              paragraph={{ rows: 2, width: ["80%", "55%"] }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (files.isError) {
    return (
      <EmptyState
        title={t("files.list.error")}
        description={errorMessage(files.error)}
        action={<Button onClick={() => void files.refetch()}>{t("common.retry")}</Button>}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        compact={compactEmpty}
        icon={<PaperClipOutlined />}
        title={emptyTitle ?? t("files.list.empty")}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const total = files.data?.meta.total ?? 0;

  return (
    <>
      <ul
        className={layout === "list" ? styles.list : styles.grid}
        aria-label={t("files.list.label")}
      >
        {items.map((file, index) => (
          <li key={file.id} className={styles.card}>
            <button
              type="button"
              className={styles.cardMain}
              onClick={() => setPreviewIndex(index)}
              aria-label={t("files.actions.previewName", { name: file.originalName })}
            >
              <FileThumb file={file} />
              <span className={styles.cardText}>
                <span className={styles.cardTitle}>
                  <span className={styles.fileName} title={file.originalName}>
                    {file.originalName}
                  </span>
                  {showCategory && file.category === "LAB_RESULT" && (
                    <span className={styles.categoryTag}>
                      {t("files.categories.short.LAB_RESULT")}
                    </span>
                  )}
                </span>
                {file.description && (
                  <span className={styles.cardDescription} title={file.description}>
                    {file.description}
                  </span>
                )}
                <span className={styles.cardMeta}>
                  {formatBytes(file.sizeBytes, i18n.language)} · {file.uploadedByName} ·{" "}
                  {formatDateTime(file.uploadedAt ?? file.createdAt)}
                </span>
              </span>
            </button>
            <span className={styles.cardActions}>
              <Tooltip title={t("files.actions.preview")}>
                <Button
                  type="text"
                  size="small"
                  icon={<EyeOutlined />}
                  aria-label={t("files.actions.preview")}
                  onClick={() => setPreviewIndex(index)}
                />
              </Tooltip>
              <Tooltip title={t("files.actions.download")}>
                <Button
                  type="text"
                  size="small"
                  icon={<DownloadOutlined />}
                  aria-label={t("files.actions.download")}
                  onClick={() => onDownload(file)}
                />
              </Tooltip>
              {file.canDelete && (
                <Tooltip title={t("files.actions.delete")}>
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={t("files.actions.delete")}
                    onClick={() => onDelete(file)}
                  />
                </Tooltip>
              )}
            </span>
          </li>
        ))}
      </ul>
      {total > pageSize && (
        <Pagination
          className={styles.pagination}
          size="small"
          current={page}
          pageSize={pageSize}
          total={total}
          showSizeChanger={false}
          onChange={setPage}
        />
      )}
      <FilePreviewModal
        files={items}
        index={previewIndex}
        onIndexChange={setPreviewIndex}
        onClose={() => setPreviewIndex(null)}
        onDownload={onDownload}
        onDelete={onDelete}
      />
    </>
  );
}
