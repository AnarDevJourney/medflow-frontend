import {
  CloseOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ExportOutlined,
  LeftOutlined,
  RightOutlined,
  RotateRightOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from "@ant-design/icons";
import { Button, Modal, Progress, Spin, Tooltip } from "antd";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@components/ui/EmptyState";
import { formatDateTime } from "@lib/dayjs";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useLastDefined } from "@hooks/useLastDefined";
import { useFileBlob } from "../hooks/useFileBlob";
import type { FileItem } from "../services/filesService";
import {
  extensionOf,
  fileTypeLabel,
  formatBytes,
  isPreviewable,
  kindOf,
} from "../utils/fileRules";
import { FileTypeIcon } from "./FileTypeIcon";
import styles from "./FilePreview.module.css";

const ZOOMS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

export interface FilePreviewModalProps {
  files: FileItem[];
  // the open file; null = closed
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
  onDelete?: (file: FileItem) => void;
}

// Full-size viewer: images with zoom / rotate, PDFs in the browser's own
// viewer, ← → between the files of the list. Images are fetched once
// through a presigned URL into a blob (zooming never re-downloads; the
// object URL is revoked on close); PDFs open the presigned "inline" URL
// directly, so the viewer shows the real file name.
export function FilePreviewModal({
  files,
  index,
  onIndexChange,
  onClose,
  onDownload,
  onDelete,
}: FilePreviewModalProps) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const open = index !== null && files[index] !== undefined;
  const current = open ? files[index] : undefined;
  const file = useLastDefined(current);
  const [attempt, setAttempt] = useState(0);
  // HEIC, TIFF, DOCX, XLSX: browsers cannot show them — nothing is fetched
  const previewable = file ? isPreviewable(file.mimeType) : false;
  const blob = useFileBlob(
    open && file && previewable ? file.id : null,
    attempt,
    file && kindOf(file.mimeType) === "pdf" ? "url" : "blob",
  );
  // zoom / rotation belong to one file: another file starts at 100 %, upright
  const [view, setView] = useState({ id: "", zoom: 1, rotation: 0 });
  const same = view.id === file?.id;
  const zoom = same ? view.zoom : 1;
  const rotation = same ? view.rotation : 0;
  const setZoom = (next: number | ((z: number) => number)) =>
    setView({
      id: file?.id ?? "",
      rotation,
      zoom: typeof next === "function" ? next(zoom) : next,
    });
  const setRotation = (next: (r: number) => number) =>
    setView({ id: file?.id ?? "", zoom, rotation: next(rotation) });
  const count = files.length;

  const go = (step: number) => {
    if (index === null || count < 2) return;
    onIndexChange((index + step + count) % count);
  };
  const zoomBy = (step: number) =>
    setZoom((z) => {
      const i = ZOOMS.findIndex((v) => v >= z - 0.001);
      return ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (i < 0 ? 3 : i) + step))];
    });

  const kind = file ? kindOf(file.mimeType) : "other";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (kind === "image" && (event.key === "+" || event.key === "=")) zoomBy(1);
      else if (kind === "image" && event.key === "-") zoomBy(-1);
      else if (kind === "image" && event.key === "0") setZoom(1);
      else if (kind === "image" && event.key.toLowerCase() === "r")
        setRotation((r) => (r + 90) % 360);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width="min(1120px, 94vw)"
      centered
      destroyOnHidden
      styles={{
        container: { padding: 0, overflow: "hidden", borderRadius: "var(--radius-lg)" },
        body: { padding: 0 },
      }}
      aria-label={file?.originalName}
    >
      {file && (
        <div className={styles.viewer}>
          <header className={styles.header}>
            <FileTypeIcon mimeType={file.mimeType} />
            <div className={styles.title}>
              <span className={styles.name} title={file.originalName}>
                {file.originalName}
              </span>
              <span className={styles.meta}>
                {formatBytes(file.sizeBytes, i18n.language)} · {file.uploadedByName} ·{" "}
                {formatDateTime(file.uploadedAt ?? file.createdAt)}
                {count > 1 && index !== null && (
                  <span className={styles.counter}>
                    {t("files.preview.counter", { current: index + 1, total: count })}
                  </span>
                )}
              </span>
            </div>
            <div className={styles.tools}>
              {kind === "image" && blob.status === "ready" && (
                <>
                  <Tooltip title={t("files.preview.zoomOut")}>
                    <Button
                      type="text"
                      icon={<ZoomOutOutlined />}
                      onClick={() => zoomBy(-1)}
                      disabled={zoom <= ZOOMS[0]}
                      aria-label={t("files.preview.zoomOut")}
                    />
                  </Tooltip>
                  <Tooltip title={t("files.preview.reset")}>
                    <button
                      type="button"
                      className={styles.zoomValue}
                      onClick={() => setZoom(1)}
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                  </Tooltip>
                  <Tooltip title={t("files.preview.zoomIn")}>
                    <Button
                      type="text"
                      icon={<ZoomInOutlined />}
                      onClick={() => zoomBy(1)}
                      disabled={zoom >= ZOOMS[ZOOMS.length - 1]}
                      aria-label={t("files.preview.zoomIn")}
                    />
                  </Tooltip>
                  <Tooltip title={t("files.preview.rotate")}>
                    <Button
                      type="text"
                      icon={<RotateRightOutlined />}
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      aria-label={t("files.preview.rotate")}
                    />
                  </Tooltip>
                  <span className={styles.divider} aria-hidden="true" />
                </>
              )}
              {blob.status === "ready" && (
                <Tooltip title={t("files.preview.newTab")}>
                  <Button
                    type="text"
                    icon={<ExportOutlined />}
                    href={blob.url}
                    target="_blank"
                    rel="noopener"
                    aria-label={t("files.preview.newTab")}
                  />
                </Tooltip>
              )}
              <Tooltip title={t("files.actions.download")}>
                <Button
                  type="text"
                  icon={<DownloadOutlined />}
                  onClick={() => onDownload(file)}
                  aria-label={t("files.actions.download")}
                />
              </Tooltip>
              {onDelete && file.canDelete && (
                <Tooltip title={t("files.actions.delete")}>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => onDelete(file)}
                    aria-label={t("files.actions.delete")}
                  />
                </Tooltip>
              )}
              <span className={styles.divider} aria-hidden="true" />
              <Tooltip title={t("common.close")}>
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  onClick={onClose}
                  aria-label={t("common.close")}
                />
              </Tooltip>
            </div>
          </header>

          <div
            className={[styles.stage, kind === "pdf" && styles.stagePdf]
              .filter(Boolean)
              .join(" ")}
          >
            {count > 1 && (
              <>
                <button
                  type="button"
                  className={`${styles.nav} ${styles.prev}`}
                  onClick={() => go(-1)}
                  aria-label={t("files.preview.previous")}
                >
                  <LeftOutlined />
                </button>
                <button
                  type="button"
                  className={`${styles.nav} ${styles.next}`}
                  onClick={() => go(1)}
                  aria-label={t("files.preview.next")}
                >
                  <RightOutlined />
                </button>
              </>
            )}

            {!previewable && (
              <div className={styles.unsupported}>
                <FileTypeIcon mimeType={file.mimeType} />
                <span className={styles.unsupportedTitle}>
                  {t("files.preview.unsupported", {
                    type:
                      extensionOf(file.originalName).toUpperCase() ||
                      fileTypeLabel(file.mimeType),
                  })}
                </span>
                <span className={styles.unsupportedText}>
                  {t(
                    `files.preview.unsupportedHint.${kind === "photo" ? "photo" : "office"}`,
                  )}
                </span>
                <Button
                  type="primary"
                  icon={<DownloadOutlined />}
                  onClick={() => onDownload(file)}
                >
                  {t("files.actions.download")}
                </Button>
              </div>
            )}

            {previewable && (blob.status === "loading" || blob.status === "idle") && (
              <div className={styles.loading}>
                {blob.status === "loading" && blob.progress !== null ? (
                  <Progress type="circle" size={64} percent={blob.progress} />
                ) : (
                  <Spin size="large" />
                )}
                <span>{t("files.preview.loading")}</span>
              </div>
            )}

            {blob.status === "error" && (
              <div className={styles.loading}>
                <EmptyState
                  title={t("files.preview.error")}
                  description={errorMessage(blob.error)}
                  action={
                    <Button onClick={() => setAttempt((a) => a + 1)}>
                      {t("common.retry")}
                    </Button>
                  }
                />
              </div>
            )}

            {blob.status === "ready" && kind === "image" && (
              <ImageStage
                key={blob.url}
                src={blob.url}
                alt={file.description ?? file.originalName}
                zoom={zoom}
                rotation={rotation}
              />
            )}

            {blob.status === "ready" && kind === "pdf" && (
              <iframe className={styles.pdf} src={blob.url} title={file.originalName} />
            )}
          </div>

          {file.description && (
            <footer className={styles.footer}>{file.description}</footer>
          )}
        </div>
      )}
    </Modal>
  );
}

// The image fitted into the stage, then zoomed and rotated with real sizes
// (not a CSS scale), so a zoomed or turned picture can be scrolled to every
// edge instead of being cut off.
function ImageStage({
  src,
  alt,
  zoom,
  rotation,
}: {
  src: string;
  alt: string;
  zoom: number;
  rotation: number;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setStage({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const turned = rotation % 180 !== 0;
  let w = 0;
  let h = 0;
  if (natural && stage.w > 0) {
    const boxW = turned ? natural.h : natural.w;
    const boxH = turned ? natural.w : natural.h;
    const fit = Math.min((stage.w * 0.92) / boxW, (stage.h * 0.92) / boxH, 1);
    w = natural.w * fit * zoom;
    h = natural.h * fit * zoom;
  }

  return (
    <div ref={stageRef} className={styles.imageScroll}>
      <div
        className={styles.imageFrame}
        style={{ width: turned ? h : w, height: turned ? w : h }}
      >
        <img
          src={src}
          alt={alt}
          className={styles.image}
          style={{
            width: w || undefined,
            height: h || undefined,
            visibility: natural ? "visible" : "hidden",
            transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
          }}
          draggable={false}
          onLoad={(e) =>
            setNatural({
              w: e.currentTarget.naturalWidth,
              h: e.currentTarget.naturalHeight,
            })
          }
        />
      </div>
    </div>
  );
}
