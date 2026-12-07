import dayjs, { CLINIC_TZ } from "@lib/dayjs";
import type { DashboardPeriod, Range } from "../services/dashboardService";

export const PERIODS: DashboardPeriod[] = ["7d", "30d", "90d", "365d"];
export const DEFAULT_PERIOD: DashboardPeriod = "30d";

const DAYS: Record<DashboardPeriod, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "365d": 365,
};

// The period as clinic days, today included: "30d" = today and the 29 before
export function periodRange(period: DashboardPeriod): Range {
  const today = dayjs().tz(CLINIC_TZ);
  return {
    from: today.subtract(DAYS[period] - 1, "day").format("YYYY-MM-DD"),
    to: today.format("YYYY-MM-DD"),
  };
}

export const periodDays = (period: DashboardPeriod) => DAYS[period];
