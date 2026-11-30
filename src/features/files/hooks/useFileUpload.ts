import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import {
  completeUpload,
  createUpload,
  deleteFile,
  StorageUploadError,
  uploadToStorage,
  type FileCategory,
  type FileItem,
} from "../services/filesService";
import {
  checkFile,
  CATEGORY_RULES,
  formatBytes,
  mimeOf,
  typeLabels,
} from "../utils/fileRules";
import { filesKey } from "./useFiles";

export type UploadStatus =
  | "preparing" // asking file-service for the presigned form
  | "uploading" // bytes going to storage
  | "verifying" // file-service checks size + real type
  | "done"
  | "error"
  | "cancelled";

export interface UploadItem {
  key: string;
  file: File;
  status: UploadStatus;
  progress: number;
  error: string | null;
  // a transfer / server hiccup (not a rule the file breaks) → can be retried
  retryable: boolean;
  // set once file-service created the PENDING row
  fileId: string | null;
  result: FileItem | null;
}

export interface UseFileUploadOptions {
  category: FileCategory;
  ownerId: string | null;
  description?: string;
  onUploaded?: (file: FileItem) => void;
}

const ACTIVE: UploadStatus[] = ["preparing", "uploading", "verifying"];
export const isActive = (item: UploadItem) => ACTIVE.includes(item.status);

let counter = 0;
const nextKey = () => `upload-${Date.now()}-${++counter}`;

// The upload queue behind <FileUploader>. Each file runs the three steps
// (create → POST to storage with progress → complete) on its own; cancel
// aborts the transfer and drops the pending row on the server. Unmounting
// cancels whatever is still running.
export function useFileUpload({
  category,
  ownerId,
  description,
  onUploaded,
}: UseFileUploadOptions) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const pending = useRef(new Map<string, string>()); // key → fileId not completed yet
  const onUploadedRef = useRef(onUploaded);
  useEffect(() => {
    onUploadedRef.current = onUploaded;
  });

  const patch = useCallback((key: string, changes: Partial<UploadItem>) => {
    setItems((list) => list.map((it) => (it.key === key ? { ...it, ...changes } : it)));
  }, []);

  const problemText = useCallback(
    (file: File) => {
      const problem = checkFile(file, category);
      if (!problem) return null;
      const rule = CATEGORY_RULES[category];
      return t(`files.problems.${problem}`, {
        types: typeLabels(category),
        max: formatBytes(rule.maxBytes, i18n.language),
      });
    },
    [category, t, i18n.language],
  );

  const failText = useCallback(
    (error: unknown) => {
      if (error instanceof StorageUploadError)
        return t(`files.storageErrors.${error.code}`);
      if (isApiError(error, "BUSINESS_RULE")) {
        const reason = (error.details as { reason?: string } | null)?.reason;
        if (reason) return t(`files.reasons.${reason}`, { defaultValue: error.message });
      }
      if (isApiError(error, "VALIDATION_ERROR")) {
        return Object.values(error.fieldErrors)[0] ?? error.message;
      }
      return errorMessage(error);
    },
    [t, errorMessage],
  );

  const run = useCallback(
    async (key: string, file: File) => {
      if (!ownerId) return;
      const controller = new AbortController();
      controllers.current.set(key, controller);
      let fileId: string | null = null;
      try {
        const ticket = await createUpload({
          category,
          ownerId,
          fileName: file.name,
          mimeType: mimeOf(file),
          sizeBytes: file.size,
          description: description?.trim() || undefined,
        });
        fileId = ticket.file.id;
        pending.current.set(key, fileId);
        if (controller.signal.aborted)
          throw new StorageUploadError("ABORTED", "cancelled");
        patch(key, { status: "uploading", fileId, progress: 0 });

        await uploadToStorage(ticket, file, {
          signal: controller.signal,
          onProgress: (progress) => patch(key, { progress }),
        });

        patch(key, { status: "verifying", progress: 100 });
        let result: FileItem;
        try {
          result = await completeUpload(fileId);
        } catch (error) {
          // storage is eventually consistent behind a proxy: one more try
          if (!isApiError(error, "CONFLICT")) throw error;
          await new Promise((r) => setTimeout(r, 600));
          result = await completeUpload(fileId);
        }
        pending.current.delete(key);
        patch(key, { status: "done", result });
        void qc.invalidateQueries({ queryKey: filesKey });
        onUploadedRef.current?.(result);
      } catch (error) {
        const cancelled = error instanceof StorageUploadError && error.code === "ABORTED";
        // a pending row never completed is dropped right away (the server
        // job would sweep it later anyway); a FAILED one is already dead
        if (fileId && pending.current.has(key)) {
          pending.current.delete(key);
          void deleteFile(fileId).catch(() => undefined);
        }
        const final =
          isApiError(error, "FORBIDDEN") ||
          isApiError(error, "VALIDATION_ERROR") ||
          isApiError(error, "NOT_FOUND") ||
          isApiError(error, "BUSINESS_RULE");
        patch(
          key,
          cancelled
            ? { status: "cancelled", error: null }
            : { status: "error", error: failText(error), retryable: !final },
        );
      } finally {
        controllers.current.delete(key);
      }
    },
    [category, ownerId, description, patch, qc, failText],
  );

  const add = useCallback(
    (files: File[]) => {
      const created: UploadItem[] = files.map((file) => {
        const problem = problemText(file);
        return {
          key: nextKey(),
          file,
          status: problem ? "error" : "preparing",
          progress: 0,
          error: problem,
          retryable: false,
          fileId: null,
          result: null,
        };
      });
      setItems((list) => [...created, ...list]);
      for (const item of created) {
        if (item.status === "preparing") void run(item.key, item.file);
      }
    },
    [problemText, run],
  );

  const cancel = useCallback((key: string) => {
    controllers.current.get(key)?.abort();
  }, []);

  const retry = useCallback(
    (key: string) => {
      const item = items.find((it) => it.key === key);
      if (!item || isActive(item) || !item.retryable) return;
      patch(key, {
        status: "preparing",
        progress: 0,
        error: null,
        retryable: false,
        fileId: null,
      });
      void run(key, item.file);
    },
    [items, patch, run],
  );

  const dismiss = useCallback((key: string) => {
    setItems((list) => list.filter((it) => it.key !== key || isActive(it)));
  }, []);

  const clearFinished = useCallback(() => {
    setItems((list) => list.filter(isActive));
  }, []);

  // Cancelled rows fade away by themselves
  useEffect(() => {
    if (!items.some((it) => it.status === "cancelled")) return;
    const timer = setTimeout(
      () => setItems((list) => list.filter((it) => it.status !== "cancelled")),
      2500,
    );
    return () => clearTimeout(timer);
  }, [items]);

  // Leaving the page: stop transfers, drop pending rows
  useEffect(() => {
    const running = controllers.current;
    const waiting = pending.current;
    return () => {
      running.forEach((c) => c.abort());
      waiting.forEach((id) => void deleteFile(id).catch(() => undefined));
    };
  }, []);

  return {
    items,
    add,
    cancel,
    retry,
    dismiss,
    clearFinished,
    busy: items.some(isActive),
  };
}
