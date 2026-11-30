import { CameraOutlined, DeleteOutlined } from "@ant-design/icons";
import { App, Button, Progress } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "@components/ui/UserAvatar";
import { currentUserQueryKey } from "@features/auth/hooks/useCurrentUser";
import { updateProfile, type CurrentUser } from "@features/auth/services/authService";
import { deleteFile, FILE_RULES, formatBytes, useFileUpload } from "@features/files";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import styles from "./ProfilePhoto.module.css";

// Own profile photo: pick an image → it goes straight to the storage
// (progress on the avatar, cancel), then PATCH /auth/me links it and the
// previous photo is deleted. Remove unlinks and deletes it.
export function ProfilePhoto({ user }: { user: CurrentUser }) {
  const { t, i18n } = useTranslation();
  const { message, modal } = App.useApp();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [linking, setLinking] = useState(false);

  const link = async (fileId: string | null) => {
    const previous = user.avatarFileId;
    setLinking(true);
    try {
      const saved = await updateProfile({ avatarFileId: fileId });
      qc.setQueryData(currentUserQueryKey, saved);
      void qc.invalidateQueries({ queryKey: ["staff"] });
      if (previous && previous !== fileId)
        void deleteFile(previous).catch(() => undefined);
      void message.success(t(fileId ? "profile.photo.saved" : "profile.photo.removed"));
    } catch (error) {
      if (fileId) void deleteFile(fileId).catch(() => undefined);
      void message.error(errorMessage(error));
    } finally {
      setLinking(false);
    }
  };

  const upload = useFileUpload({
    category: "AVATAR",
    ownerId: user.id,
    onUploaded: (file) => void link(file.id),
  });
  const current = upload.items[0];
  const running = upload.busy;
  const failed = current?.status === "error" ? current.error : null;

  const remove = () =>
    modal.confirm({
      title: t("profile.photo.removeTitle"),
      okText: t("profile.photo.remove"),
      okButtonProps: { danger: true },
      cancelText: t("common.cancel"),
      onOk: () => link(null),
    });

  return (
    <div className={styles.photo}>
      <button
        type="button"
        className={styles.avatarButton}
        onClick={() => input.current?.click()}
        disabled={running || linking}
        aria-label={
          user.avatarFileId ? t("profile.photo.change") : t("profile.photo.add")
        }
      >
        <UserAvatar
          firstName={user.firstName}
          lastName={user.lastName}
          fileId={user.avatarFileId}
          size={88}
        />
        {running ? (
          <span className={styles.progress}>
            <Progress
              type="circle"
              size={88}
              percent={current?.progress ?? 0}
              showInfo={false}
              strokeWidth={5}
            />
          </span>
        ) : (
          <span className={styles.camera} aria-hidden="true">
            <CameraOutlined />
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          upload.clearFinished();
          upload.add([file]);
        }}
      />
      <div className={styles.actions}>
        {running ? (
          <Button size="small" onClick={() => current && upload.cancel(current.key)}>
            {t("files.uploader.cancel")}
          </Button>
        ) : (
          <>
            <Button
              size="small"
              icon={<CameraOutlined />}
              loading={linking}
              onClick={() => input.current?.click()}
            >
              {user.avatarFileId ? t("profile.photo.change") : t("profile.photo.add")}
            </Button>
            {user.avatarFileId && (
              <Button
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
                disabled={linking}
                onClick={remove}
                aria-label={t("profile.photo.remove")}
                title={t("profile.photo.remove")}
              />
            )}
          </>
        )}
      </div>
      <span
        className={failed ? styles.error : styles.hint}
        role={failed ? "alert" : undefined}
      >
        {failed ??
          t("profile.photo.hint", {
            max: formatBytes(FILE_RULES.AVATAR.maxBytes, i18n.language),
          })}
      </span>
    </div>
  );
}
