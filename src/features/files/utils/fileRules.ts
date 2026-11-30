import type { FileCategory } from "../services/filesService";

const MB = 1024 * 1024;

// Same rules as file-service (file-rules.ts): checked here first for a
// quick answer, the server decides anyway (and reads the real type).
export const MIME_EXTENSIONS: Record<string, readonly string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
};

export interface CategoryRule {
  mimes: readonly string[];
  maxBytes: number;
}

export const CATEGORY_RULES: Record<FileCategory, CategoryRule> = {
  PATIENT_DOCUMENT: {
    mimes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    maxBytes: 20 * MB,
  },
  LAB_RESULT: {
    mimes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    maxBytes: 20 * MB,
  },
  AVATAR: { mimes: ["image/jpeg", "image/png", "image/webp"], maxBytes: 2 * MB },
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

// The browser's type, or one guessed from the extension when it gives none
export function mimeOf(file: File): string {
  if (file.type) return file.type === "image/jpg" ? "image/jpeg" : file.type;
  const ext = extensionOf(file.name);
  return Object.keys(MIME_EXTENSIONS).find((m) => MIME_EXTENSIONS[m].includes(ext)) ?? "";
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

// Short labels of the allowed types: "PDF, JPG, PNG, WEBP"
export const typeLabels = (category: FileCategory) =>
  CATEGORY_RULES[category].mimes
    .map((m) => MIME_EXTENSIONS[m][0].toUpperCase())
    .join(", ");

export type FileKind = "pdf" | "image" | "other";

export const kindOf = (mimeType: string): FileKind =>
  mimeType === "application/pdf"
    ? "pdf"
    : mimeType.startsWith("image/")
      ? "image"
      : "other";

// 1 KB = 1024 B; one decimal below 10
export function formatBytes(bytes: number, locale: string): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  return `${value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits })} ${units[unit]}`;
}

// "PDF", "JPG", "PNG", "WEBP" — never the raw MIME string in the UI
export const fileTypeLabel = (mimeType: string) =>
  MIME_EXTENSIONS[mimeType]?.[0]?.toUpperCase() ??
  mimeType.split("/").pop()?.toUpperCase() ??
  "";
