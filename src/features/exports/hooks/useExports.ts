import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useCan, type PermissionCheck } from "@features/permissions/hooks/usePermissions";
import {
  ACTIVE_EXPORT_STATUSES,
  cancelExport,
  createExport,
  getExportDownload,
  getExportLimits,
  listExports,
  openDownload,
  retryExport,
} from "../services/exportsService";

// Every exports query starts with this — a socket push invalidates all
export const exportsKey = ["exports"] as const;

// While an export runs the list refreshes on its own (progress)
const POLL_MS = 2000;

export function useExportsList(query: { page: number; limit: number }) {
  return useQuery({
    queryKey: [...exportsKey, "list", query],
    queryFn: () => listExports(query),
    placeholderData: keepPreviousData,
    refetchInterval: (q) =>
      q.state.data?.items.some((job) => ACTIVE_EXPORT_STATUSES.includes(job.status))
        ? POLL_MS
        : false,
  });
}

// Limits shown in the dialog before anything is sent
export function useExportLimits(enabled = true) {
  return useQuery({
    queryKey: [...exportsKey, "limits"],
    queryFn: getExportLimits,
    enabled,
    staleTime: 10 * 60_000,
  });
}

// Only for those who may export (backend checks the same)
export function useCanExport(readPermission: PermissionCheck) {
  const can = useCan();
  return can("data.export") && can(readPermission);
}

export function useExportActions() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: exportsKey });
  const create = useMutation({ mutationFn: createExport, onSettled: invalidate });
  const cancel = useMutation({ mutationFn: cancelExport, onSettled: invalidate });
  const retry = useMutation({ mutationFn: retryExport, onSettled: invalidate });
  const download = useMutation({
    mutationFn: getExportDownload,
    onSuccess: ({ url }) => openDownload(url),
    onError: invalidate, // e.g. it just expired: the row updates
  });
  return { create, cancel, retry, download };
}

interface RuleDetails {
  reason?: string;
  limit?: number;
  count?: number;
}

// Clear texts for the export errors ("The limit is 100 000 rows …"),
// everything else as usual
export function useExportErrorMessage() {
  const { t, i18n } = useTranslation();
  const generic = useErrorMessage();
  return useCallback(
    (error: unknown): string => {
      const n = (value: number | undefined) =>
        (value ?? 0).toLocaleString(i18n.language === "en" ? "en-US" : "ru-RU");
      if (isApiError(error, "BUSINESS_RULE")) {
        const d = (error.details ?? {}) as RuleDetails;
        switch (d.reason) {
          case "EXPORT_EMPTY":
            return t("exports.errors.empty");
          case "EXPORT_TOO_LARGE":
            return t("exports.errors.tooLarge", { limit: n(d.limit), rows: n(d.count) });
          case "TOO_MANY_EXPORTS":
            return t("exports.errors.tooMany", { limit: d.limit ?? 0 });
        }
      }
      if (isApiError(error, "VALIDATION_ERROR")) return t("exports.errors.invalid");
      if (isApiError(error, "INVALID_STATUS")) return t("exports.errors.invalidStatus");
      if (isApiError(error, "SERVICE_UNAVAILABLE"))
        return t("exports.errors.unavailable");
      return generic(error);
    },
    [t, i18n.language, generic],
  );
}

// Why a job failed, in words (errorCode from export-service)
export function useExportFailureText() {
  const { t } = useTranslation();
  return useCallback(
    (code: string | null) =>
      t(`exports.failure.${code ?? "INTERNAL"}`, {
        defaultValue: t("exports.failure.INTERNAL"),
      }),
    [t],
  );
}
