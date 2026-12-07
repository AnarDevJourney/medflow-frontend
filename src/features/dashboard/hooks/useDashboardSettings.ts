import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  getDashboardSettings,
  resetDashboardSettings,
  updateDashboardSettings,
  type DashboardSettings,
  type DashboardSettingsPatch,
} from "../services/dashboardService";

const DEFAULTS: DashboardSettings = { widgets: null, period: null, updatedAt: null };

export const dashboardSettingsKey = (userId: string | undefined) =>
  ["configurations", "dashboard", userId] as const;

// Last known layout per user and browser → the grid renders in the right
// order at once on the next visit (no reshuffle when the real one arrives)
const snapshotKey = (userId: string) => `medflow-dashboard:${userId}`;

function readSnapshot(userId: string | undefined): DashboardSettings | undefined {
  if (!userId) return undefined;
  try {
    const raw = localStorage.getItem(snapshotKey(userId));
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : undefined;
  } catch {
    return undefined;
  }
}

export function useDashboardSettings(userId: string | undefined) {
  const query = useQuery({
    queryKey: dashboardSettingsKey(userId),
    queryFn: getDashboardSettings,
    enabled: Boolean(userId),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    placeholderData: () => readSnapshot(userId),
  });

  useEffect(() => {
    if (!userId || !query.data || query.isPlaceholderData) return;
    try {
      localStorage.setItem(snapshotKey(userId), JSON.stringify(query.data));
    } catch {
      // only a convenience
    }
  }, [userId, query.data, query.isPlaceholderData]);

  // service down → the default layout, the dashboard still works
  return query.data ?? (query.isError ? DEFAULTS : undefined);
}

// Every change goes into the cache first (instant), then to the server in
// order (one mutation scope)
export function useDashboardSettingsActions(userId: string | undefined) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { t } = useTranslation();
  const key = dashboardSettingsKey(userId);

  const onError = useCallback(() => {
    void message.error(t("dashboard.saveError"));
    void queryClient.invalidateQueries({ queryKey: dashboardSettingsKey(userId) });
  }, [message, t, queryClient, userId]);

  const { mutate: patch } = useMutation({
    mutationFn: updateDashboardSettings,
    scope: { id: "dashboard-settings" },
    onError,
  });
  const { mutate: reset } = useMutation({
    mutationFn: resetDashboardSettings,
    scope: { id: "dashboard-settings" },
    onError,
  });

  return useMemo(
    () => ({
      update(change: DashboardSettingsPatch) {
        queryClient.setQueryData<DashboardSettings>(key, (old) => ({
          ...(old ?? DEFAULTS),
          ...change,
        }));
        patch(change);
      },
      reset() {
        queryClient.setQueryData<DashboardSettings>(key, (old) => ({
          ...DEFAULTS,
          period: old?.period ?? null, // reset is about the layout, not the range
        }));
        reset(undefined, {
          onSuccess: () => {
            const period = queryClient.getQueryData<DashboardSettings>(key)?.period;
            if (period) patch({ period });
          },
        });
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient, patch, reset, userId],
  );
}
