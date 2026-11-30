import {
  FileExcelOutlined,
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileWordOutlined,
} from "@ant-design/icons";
import { kindOf } from "../utils/fileRules";
import styles from "./Files.module.css";

const ICONS = {
  pdf: FilePdfOutlined,
  image: FileImageOutlined,
  photo: FileImageOutlined,
  word: FileWordOutlined,
  excel: FileExcelOutlined,
  other: FileOutlined,
};

// Small tinted tile for a file type: PDF red, images teal, Word blue,
// Excel green, the rest grey
export function FileTypeIcon({
  mimeType,
  size = "md",
}: {
  mimeType: string;
  size?: "sm" | "md";
}) {
  const kind = kindOf(mimeType);
  const Icon = ICONS[kind];
  return (
    <span
      className={[
        styles.typeIcon,
        styles[kind === "photo" ? "image" : kind],
        size === "sm" && styles.typeIconSm,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}
