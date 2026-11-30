import { FileImageOutlined, FileOutlined, FilePdfOutlined } from "@ant-design/icons";
import { kindOf } from "../utils/fileRules";
import styles from "./Files.module.css";

// Small tinted tile for a file type: PDF red, images teal, the rest grey
export function FileTypeIcon({
  mimeType,
  size = "md",
}: {
  mimeType: string;
  size?: "sm" | "md";
}) {
  const kind = kindOf(mimeType);
  const Icon =
    kind === "pdf"
      ? FilePdfOutlined
      : kind === "image"
        ? FileImageOutlined
        : FileOutlined;
  return (
    <span
      className={[styles.typeIcon, styles[kind], size === "sm" && styles.typeIconSm]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}
