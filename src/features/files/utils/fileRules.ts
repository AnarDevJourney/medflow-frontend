import type { FileCategory } from "../services/filesService";

const MB = 1024 * 1024;

// Same rules as file-service (file-rules.ts): checked here first for a
// quick answer, the server decides anyway (and reads the real type).
export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const MIME_EXTENSIONS: Record<string, readonly string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/heic": ["heic", "heif"],
  "image/heif": ["heif", "heic"],
  "image/tiff": ["tiff", "tif"],
  [DOCX_MIME]: ["docx"],
  [XLSX_MIME]: ["xlsx"],
};

const DOCUMENT_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
  DOCX_MIME,
  XLSX_MIME,
];

export interface CategoryRule {
  mimes: readonly string[];
  maxBytes: number;
}

export const CATEGORY_RULES: Record<FileCategory, CategoryRule> = {
  PATIENT_DOCUMENT: {
    mimes: DOCUMENT_MIMES,
    maxBytes: 100 * MB,
  },
  LAB_RESULT: {
    mimes: DOCUMENT_MIMES,
    maxBytes: 100 * MB,
  },
  AVATAR: { mimes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 5 * MB },
};

// <input accept>: types and extensions (some systems report no type)
export const acceptFor = (category: FileCategory) =>
  CATEGORY_RULES[category].mimes
    .flatMap((m) => [m, ...MIME_EXTENSIONS[m].map((e) => `.${e}`)])
    .join(",");

export const extensionOf = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
};

// The browser's type when it is one we know, else one guessed from the
// extension (Windows often reports nothing — or octet-stream — for HEIC)
export function mimeOf(file: File): string {
  const type = file.type === "image/jpg" ? "image/jpeg" : file.type;
  if (type in MIME_EXTENSIONS) return type;
  const ext = extensionOf(file.name);
  return (
    Object.keys(MIME_EXTENSIONS).find((m) => MIME_EXTENSIONS[m][0] === ext) ??
    Object.keys(MIME_EXTENSIONS).find((m) => MIME_EXTENSIONS[m].includes(ext)) ??
    type
  );
}

export type FileProblem = "type" | "size" | "empty" | "extension";

export function checkFile(file: File, category: FileCategory): FileProblem | null {
  const rule = CATEGORY_RULES[category];
  const mime = mimeOf(file);
  if (!rule.mimes.includes(mime)) return "type";
  if (!MIME_EXTENSIONS[mime].includes(extensionOf(file.name))) return "extension";
  if (file.size === 0) return "empty";
  if (file.size > rule.maxBytes) return "size";
  return null;
}

// Short labels of the allowed types: "PDF, JPG, PNG, WEBP, HEIC, TIFF, …"
export const typeLabels = (category: FileCategory) =>
  [
    ...new Set(
      CATEGORY_RULES[category].mimes.map((m) => MIME_EXTENSIONS[m][0].toUpperCase()),
    ),
  ].join(", ");

// pdf / image: shown in the viewer · photo: an image browsers cannot draw
// (HEIC, TIFF — download to open) · word / excel / other: download only
export type FileKind = "pdf" | "image" | "photo" | "word" | "excel" | "other";

const VIEWABLE_IMAGES = ["image/jpeg", "image/png", "image/webp"];

export const kindOf = (mimeType: string): FileKind => {
  if (mimeType === "application/pdf") return "pdf";
  if (VIEWABLE_IMAGES.includes(mimeType)) return "image";
  if (mimeType.startsWith("image/")) return "photo";
  if (mimeType === DOCX_MIME) return "word";
  if (mimeType === XLSX_MIME) return "excel";
  return "other";
};

// The viewer can show it in the browser
export const isPreviewable = (mimeType: string) => {
  const kind = kindOf(mimeType);
  return kind === "pdf" || kind === "image";
};

// 1 KB = 1024 B; one decimal below 10
export function formatBytes(bytes: number, locale: string): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = unit === 0 || value >= 10 || Number.isInteger(value) ? 0 : 1;
  return `${value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits })} ${units[unit]}`;
}

// "PDF", "JPG", "PNG", "WEBP" — never the raw MIME string in the UI
export const fileTypeLabel = (mimeType: string) =>
  MIME_EXTENSIONS[mimeType]?.[0]?.toUpperCase() ??
  mimeType.split("/").pop()?.toUpperCase() ??
  "";
