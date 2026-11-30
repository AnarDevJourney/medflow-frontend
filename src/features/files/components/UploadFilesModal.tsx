import { CloudUploadOutlined } from "@ant-design/icons";
import { Input } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import type { FileCategory, FileItem } from "../services/filesService";
import { FileUploader } from "./FileUploader";
import styles from "./Files.module.css";

// "Upload documents" dialog: an optional description for this batch and the
// shared uploader. Closing waits until running transfers end (or are
// cancelled) — a half-sent file is never left behind silently.
export function UploadFilesModal({
  open,
  onClose,
  category,
  ownerId,
  title,
  description,
  withNote = true,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  category: FileCategory;
  ownerId: string;
  title: string;
  description?: string;
  withNote?: boolean;
  onUploaded?: (file: FileItem) => void;
}) {
  const { t } = useTranslation();
  const noteId = useId();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  // a fresh uploader (empty queue) every time the dialog opens
  const [round, setRound] = useState(0);

  return (
    <AppModal
      open={open}
      onClose={() => !busy && onClose()}
      afterClose={() => {
        setNote("");
        setRound((r) => r + 1);
      }}
      title={title}
      description={description}
      icon={<CloudUploadOutlined />}
      size="lg"
      closable={!busy}
      cancelText={false}
      primaryAction={{
        label: busy ? t("files.upload.waiting") : t("files.upload.done"),
        disabled: busy,
        onClick: onClose,
      }}
    >
      <div className={styles.uploadModal}>
        {withNote && (
          <label className={styles.noteField} htmlFor={noteId}>
            <span>
              {t("files.upload.note")}{" "}
              <span className={styles.optional}>{t("files.upload.optional")}</span>
            </span>
            <Input
              id={noteId}
              value={note}
              maxLength={255}
              placeholder={t("files.upload.notePlaceholder")}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        )}
        <FileUploader
          key={round}
          category={category}
          ownerId={ownerId}
          description={note}
          onUploaded={onUploaded}
          onBusyChange={setBusy}
        />
      </div>
    </AppModal>
  );
}
