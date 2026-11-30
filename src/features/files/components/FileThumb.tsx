import { useState } from "react";
import { fileContentUrl, type FileItem } from "../services/filesService";
import { kindOf } from "../utils/fileRules";
import { FileTypeIcon } from "./FileTypeIcon";
import styles from "./Files.module.css";

// Preview tile of a file card: images load through the API's redirect link
// (the session cookie authorises it, the storage URL behind it is
// short-lived); PDFs and failed images show the type tile.
export function FileThumb({ file }: { file: FileItem }) {
  const [failed, setFailed] = useState(false);
  const image = kindOf(file.mimeType) === "image" && !failed;
  return (
    <span
      className={[styles.thumb, !image && styles.thumbIcon].filter(Boolean).join(" ")}
    >
      {image ? (
        <img
          src={fileContentUrl(file.id)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <FileTypeIcon mimeType={file.mimeType} />
      )}
    </span>
  );
}
