import { Avatar } from "antd";
import { useState } from "react";
import { fileContentUrl } from "@features/files/services/filesService";
import styles from "./UserAvatar.module.css";

interface UserAvatarProps {
  firstName: string;
  lastName: string;
  size?: number;
  // profile photo (file-service id); initials while it loads or if it fails
  fileId?: string | null;
}

// The person's photo, or their initials. The photo URL goes through the API
// (session cookie → short-lived storage link), so it never goes stale.
export function UserAvatar({ firstName, lastName, size = 32, fileId }: UserAvatarProps) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toLocaleUpperCase("az");
  const [failed, setFailed] = useState<string | null>(null);
  const src = fileId && failed !== fileId ? fileContentUrl(fileId) : undefined;
  return (
    <Avatar
      size={size}
      className={styles.avatar}
      style={{ fontSize: Math.round(size * 0.38) }}
      src={src}
      alt=""
      draggable={false}
      onError={() => {
        setFailed(fileId ?? null);
        return true;
      }}
    >
      {initials}
    </Avatar>
  );
}
