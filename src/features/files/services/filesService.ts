import { api } from "@lib/api/client";
import type { Paginated } from "@models/api";

export type FileCategory = "PATIENT_DOCUMENT" | "LAB_RESULT" | "AVATAR";
export type FileOwnerType = "PATIENT" | "LAB_ORDER" | "USER";
export type FileStatus = "PENDING" | "AVAILABLE" | "FAILED";

// One file (file-service). Bytes are never served by our API: previews and
// downloads use a short-lived presigned URL straight from the storage.
export interface FileItem {
  id: string;
  category: FileCategory;
  ownerType: FileOwnerType;
  ownerId: string;
  patientId: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  description: string | null;
  status: FileStatus;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string | null;
  createdAt: string;
  canDelete: boolean;
}

// Step 1 answer: the PENDING file + the form the browser posts to storage
export interface UploadTicket {
  file: FileItem;
  upload: {
    url: string;
    fields: Record<string, string>;
    expiresAt: string;
    maxBytes: number;
  };
}

export interface NewUpload {
  category: FileCategory;
  // patientId / labOrderId / own userId
  ownerId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  description?: string;
}

export interface FileQuery {
  ownerType?: FileOwnerType;
  ownerId?: string;
  patientId?: string;
  category?: FileCategory;
  search?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export interface DownloadUrl {
  url: string;
  expiresAt: string;
  fileName: string;
  mimeType: string;
}

export async function createUpload(body: NewUpload): Promise<UploadTicket> {
  const { data } = await api.post<UploadTicket>("/files", body);
  return data;
}

// The bytes are in storage → the server checks them (size, real type)
export async function completeUpload(id: string): Promise<FileItem> {
  const { data } = await api.post<FileItem>(`/files/${id}/complete`);
  return data;
}

// Cancels a pending upload, or deletes an available file (soft)
export async function deleteFile(id: string): Promise<void> {
  await api.delete(`/files/${id}`);
}

export async function listFiles(query: FileQuery): Promise<Paginated<FileItem>> {
  const { data } = await api.get<Paginated<FileItem>>("/files", { params: query });
  return data;
}

export async function getFile(id: string): Promise<FileItem> {
  const { data } = await api.get<FileItem>(`/files/${id}`);
  return data;
}

export async function updateFile(
  id: string,
  changes: { description: string | null },
): Promise<FileItem> {
  const { data } = await api.patch<FileItem>(`/files/${id}`, changes);
  return data;
}

export async function getDownloadUrl(
  id: string,
  disposition: "inline" | "attachment",
): Promise<DownloadUrl> {
  const { data } = await api.get<DownloadUrl>(`/files/${id}/download-url`, {
    params: { disposition },
  });
  return data;
}

// A plain link for <img src>: the API checks the session and redirects
// to a fresh presigned URL (relative → goes through the Vite / gateway proxy)
export const fileContentUrl = (id: string) =>
  `${import.meta.env.VITE_API_URL ?? "/api/v1"}/files/${id}/content`;

// ─── Browser → storage ────────────────────────────────────────────

export type StorageErrorCode =
  "ABORTED" | "NETWORK" | "EXPIRED" | "REJECTED" | "TOO_LARGE";

export class StorageUploadError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = "StorageUploadError";
    this.code = code;
  }
}

// The presigned POST: the policy fields first, the file last (S3 rule).
// XMLHttpRequest, not fetch: it reports upload progress. No cookies go to
// the storage — the signature in the form is the only credential.
export function uploadToStorage(
  ticket: UploadTicket,
  file: File,
  opts: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {},
): Promise<void> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(ticket.upload.fields)) {
      form.append(key, value);
    }
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", ticket.upload.url);
    xhr.withCredentials = false;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && opts.onProgress) {
        opts.onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        opts.onProgress?.(100);
        resolve();
        return;
      }
      reject(storageError(xhr.status, xhr.responseText));
    };
    xhr.onerror = () => reject(new StorageUploadError("NETWORK", "Storage unreachable"));
    xhr.onabort = () => reject(new StorageUploadError("ABORTED", "Upload cancelled"));

    if (opts.signal) {
      if (opts.signal.aborted) {
        reject(new StorageUploadError("ABORTED", "Upload cancelled"));
        return;
      }
      opts.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(form);
  });
}

// MinIO answers S3 XML: <Error><Code>AccessDenied</Code>…</Error>
function storageError(status: number, body: string): StorageUploadError {
  const code = /<Code>([^<]+)<\/Code>/.exec(body)?.[1] ?? "";
  if (code === "EntityTooLarge" || code === "EntityTooSmall" || status === 413) {
    return new StorageUploadError("TOO_LARGE", code || "Too large");
  }
  if (/expired/i.test(body)) return new StorageUploadError("EXPIRED", "Form expired");
  return new StorageUploadError("REJECTED", code || `Storage answered ${status}`);
}
