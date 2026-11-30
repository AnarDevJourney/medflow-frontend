import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  deleteFile,
  getDownloadUrl,
  getFile,
  listFiles,
  updateFile,
  type FileQuery,
} from "../services/filesService";

export const filesKey = ["files"] as const;

export function useFiles(query: FileQuery, enabled = true) {
  return useQuery({
    queryKey: [...filesKey, "list", query],
    queryFn: () => listFiles(query),
    enabled,
    placeholderData: (previous) => previous,
  });
}

// One file's metadata (e.g. a lab report linked by id)
export function useFile(id: string | null | undefined) {
  return useQuery({
    queryKey: [...filesKey, "one", id],
    queryFn: () => getFile(id!),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useDeleteFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFile,
    onSuccess: () => qc.invalidateQueries({ queryKey: filesKey }),
  });
}

export function useUpdateFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, description }: { id: string; description: string | null }) =>
      updateFile(id, { description }),
    onSuccess: () => qc.invalidateQueries({ queryKey: filesKey }),
  });
}

// Save as: a fresh presigned "attachment" URL; the storage's
// Content-Disposition makes the browser download it without leaving the page
export function useDownloadFile() {
  return useCallback(async (id: string) => {
    const { url } = await getDownloadUrl(id, "attachment");
    const a = document.createElement("a");
    a.href = url;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, []);
}
