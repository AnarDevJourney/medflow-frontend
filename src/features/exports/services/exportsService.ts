import { api } from "@lib/api/client";
import { ApiError } from "@lib/api/errors";
import type { ApiFailure, Paginated } from "@models/api";

// export-service (DOC: exports). A small export answers with the file
// itself; a big one becomes a job that runs in the background and shows
// up in "Exports" (the user gets a notification when it is ready).

export const EXPORT_RESOURCES = [
  "patients",
  "appointments",
  "invoices",
  "prices",
  "staff",
  "history",
] as const;
export type ExportResource = (typeof EXPORT_RESOURCES)[number];

export const EXPORT_FORMATS = ["xlsx", "csv"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_SCOPES = ["selected", "page", "all"] as const;
export type ExportScope = (typeof EXPORT_SCOPES)[number];

export type ExportLocale = "az" | "ru" | "en";

export const EXPORT_STATUSES = [
  "PENDING",
  "PROCESSING",
  "READY",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type ExportStatus = (typeof EXPORT_STATUSES)[number];

// Still running: the list polls while one of these is on screen
export const ACTIVE_EXPORT_STATUSES: readonly ExportStatus[] = ["PENDING", "PROCESSING"];

export interface ExportJob {
  id: string;
  resource: ExportResource;
  format: ExportFormat;
  scope: ExportScope;
  status: ExportStatus;
  totalRows: number;
  processedRows: number;
  columns: number;
  fileName: string;
  sizeBytes: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  expiresAt: string | null;
}

export interface ExportLimits {
  syncMaxRows: number;
  maxRows: number;
  maxSelectedIds: number;
  maxActivePerUser: number;
  fileTtlHours: number;
}

export interface ExportColumnRequest {
  key: string;
  header: string;
  labels?: Record<string, string>;
}

export interface CreateExportRequest {
  resource: ExportResource;
  format: ExportFormat;
  locale: ExportLocale;
  scope: ExportScope;
  // The list endpoint's own parameters, as the table sends them
  query: Record<string, unknown>;
  ids?: string[];
  page?: number;
  limit?: number;
  columns: ExportColumnRequest[];
  sheetName?: string;
}

// What POST /exports gave back
export type CreateExportResult =
  | { mode: "file"; blob: Blob; fileName: string; rows: number }
  | { mode: "job"; job: ExportJob };

// filename*=UTF-8''… first (keeps ə, ş, ü), plain filename= as a fallback
export function fileNameFromDisposition(header: string | undefined, fallback: string) {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      // malformed → try the plain one
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : fallback;
}

// The body of a failed blob request is still the JSON error envelope
async function errorFromBlob(status: number, data: unknown): Promise<ApiError> {
  try {
    const text = data instanceof Blob ? await data.text() : JSON.stringify(data);
    const body = (JSON.parse(text) as ApiFailure).error;
    if (body?.code) return new ApiError(body);
  } catch {
    // not JSON (a proxy page) → generic below
  }
  return new ApiError({
    statusCode: status,
    code: "SERVICE_UNAVAILABLE",
    message: "The server cannot be reached, please try again",
  });
}

export async function createExport(
  body: CreateExportRequest,
): Promise<CreateExportResult> {
  const res = await api.post<Blob>("/exports", body, {
    responseType: "blob",
    // 401 still goes through the client's refresh-and-retry; every other
    // status is read here, because a blob error body needs parsing
    validateStatus: (status) => status !== 401,
    // a sync file streams for a while; no client-side cut
    timeout: 0,
  });
  if (res.status >= 400) throw await errorFromBlob(res.status, res.data);

  if (res.status === 202 || res.headers["x-export-mode"] === "job") {
    const parsed = JSON.parse(await res.data.text()) as { data: ExportJob };
    return { mode: "job", job: parsed.data };
  }
  const fallback = `${body.resource}.${body.format}`;
  return {
    mode: "file",
    blob: res.data,
    fileName: fileNameFromDisposition(
      res.headers["content-disposition"] as string | undefined,
      fallback,
    ),
    rows: Number(res.headers["x-export-rows"]) || 0,
  };
}

export async function listExports(query: {
  page?: number;
  limit?: number;
}): Promise<Paginated<ExportJob>> {
  const { data } = await api.get<Paginated<ExportJob>>("/exports", { params: query });
  return data;
}

export async function getExportLimits(): Promise<ExportLimits> {
  const { data } = await api.get<ExportLimits>("/exports/limits");
  return data;
}

export async function cancelExport(id: string): Promise<ExportJob> {
  const { data } = await api.post<ExportJob>(`/exports/${id}/cancel`);
  return data;
}

export async function retryExport(id: string): Promise<ExportJob> {
  const { data } = await api.post<ExportJob>(`/exports/${id}/retry`);
  return data;
}

// A short-lived signed link to the file in storage
export async function getExportDownload(
  id: string,
): Promise<{ url: string; fileName: string }> {
  const { data } = await api.get<{ url: string; fileName: string }>(
    `/exports/${id}/download`,
  );
  return data;
}

// Saves a blob as a file (the browser's own download)
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari needs the URL a moment after the click
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// Opens a signed storage link as a download
export function openDownload(url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
