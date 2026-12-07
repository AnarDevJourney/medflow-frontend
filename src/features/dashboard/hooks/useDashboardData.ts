import { useQuery } from "@tanstack/react-query";
import {
  getAppointmentInsights,
  getClinicalInsights,
  getFileStats,
  getHistoryStats,
  getStaffStats,
  type Range,
} from "../services/dashboardService";

// Under the feature's own key root, so the socket / mutation invalidations
// that refresh a module also refresh its dashboard numbers
const STALE = 60_000;

export const useAppointmentInsights = ({ from, to }: Range) =>
  useQuery({
    queryKey: ["appointments", "stats", "insights", from, to],
    queryFn: () => getAppointmentInsights({ from, to }),
    staleTime: STALE,
  });

export const useClinicalInsights = ({ from, to }: Range) =>
  useQuery({
    queryKey: ["records", "stats", "clinical", from, to],
    queryFn: () => getClinicalInsights({ from, to }),
    staleTime: STALE,
  });

export const useStaffStats = () =>
  useQuery({ queryKey: ["staff", "stats"], queryFn: getStaffStats, staleTime: STALE });

export const useFileStats = ({ from, to }: Range) =>
  useQuery({
    queryKey: ["files", "stats", from, to],
    queryFn: () => getFileStats({ from, to }),
    staleTime: STALE,
  });

export const useHistoryStats = ({ from, to }: Range) =>
  useQuery({
    queryKey: ["history", "stats", from, to],
    queryFn: () => getHistoryStats({ from, to }),
    staleTime: STALE,
  });
