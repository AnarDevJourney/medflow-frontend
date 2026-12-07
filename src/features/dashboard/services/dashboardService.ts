import { api } from "@lib/api/client";
import type { Role } from "@models/enums";

// The dashboard's own endpoints. Older ones (appointment overview, patient
// stats, revenue, top diagnoses, lab) keep their feature services.
export interface Range {
  from: string;
  to: string;
}

interface PeriodTotals {
  total: number;
  completed: number;
  noShow: number;
  cancelled: number;
  noShowRate: number | null;
  cancelRate: number | null;
}

// GET /appointments/stats/insights (appointments.stats)
export interface AppointmentInsights extends Range {
  current: PeriodTotals;
  previous: PeriodTotals;
  heatmap: { weekday: number; hour: number; count: number }[];
  byType: { CONSULTATION: number; FOLLOW_UP: number; CHECK_UP: number };
  funnel: { booked: number; checkedIn: number; started: number; completed: number };
  leadTime: { bucket: string; count: number }[];
  avgWaitMinutes: number | null;
  avgVisitMinutes: number | null;
  cancellations: { late: number; early: number };
}

type Names = { name: string; nameAz: string | null; nameRu: string | null };

// GET /records/stats/clinical (records.stats)
export interface ClinicalInsights extends Range {
  totals: {
    visits: number;
    visitsPrevious: number;
    patients: number;
    closed: number;
    avgVisitMinutes: number | null;
    followUpRate: number | null;
    prescriptions: number;
    allergyOverrides: number;
    labOrders: number;
    abnormalRate: number | null;
    avgTurnaroundMinutes: number | null;
  };
  daily: { date: string; visits: number; closed: number }[];
  departments: { name: string; code: string; visits: number; patients: number }[];
  chapters: { chapterNo: number; count: number }[];
  medications: (Names & { count: number })[];
  labTests: (Names & { code: string; count: number; abnormal: number })[];
  bloodPressure: { NORMAL: number; ELEVATED: number; STAGE_1: number; STAGE_2: number };
  bmi: { UNDER: number; NORMAL: number; OVER: number; OBESE: number };
  bodyRegions: { region: string; count: number }[];
}

type RoleCounts = Record<Role, number>;

// GET /staff/stats (staff.stats)
export interface StaffStats {
  totals: { active: number; invited: number; deactivated: number; awayToday: number };
  byRole: RoleCounts;
  departments: ({ name: string; code: string; total: number } & RoleCounts)[];
  hires: { month: string; count: number }[];
  upcomingTimeOff: {
    name: string;
    role: Role;
    department: string | null;
    type: "DAY_OFF" | "VACATION" | "SICK_LEAVE" | "TRAINING";
    startDate: string;
    endDate: string;
  }[];
  timeOffDays: Record<"DAY_OFF" | "VACATION" | "SICK_LEAVE" | "TRAINING", number>;
  coverage: { weekday: number; hours: number; doctors: number }[];
}

// GET /files/stats (files.stats)
export interface FileStats extends Range {
  totals: {
    files: number;
    bytes: number;
    uploadedInPeriod: number;
    deletedInPeriod: number;
  };
  byCategory: { category: string; files: number; bytes: number }[];
  byKind: { kind: string; files: number; bytes: number }[];
  daily: { date: string; files: number; bytes: number }[];
}

// GET /history/stats (history.stats)
export interface HistoryStats extends Range {
  totals: { events: number; eventsPrevious: number; actors: number };
  calendar: { date: string; count: number }[];
  bySource: { source: string; count: number }[];
  byRole: { role: string; count: number }[];
  topActors: { name: string; role: Role | null; count: number }[];
  hourly: { hour: number; count: number }[];
  emails: {
    byStatus: { QUEUED: number; SENT: number; FAILED: number };
    byTemplate: { template: string; count: number }[];
    daily: { date: string; sent: number; failed: number }[];
  };
  notifications: {
    total: number;
    urgent: number;
    readRate: number | null;
    byType: { type: string; count: number }[];
  };
}

export const getAppointmentInsights = async (range: Range) =>
  (await api.get<AppointmentInsights>("/appointments/stats/insights", { params: range }))
    .data;
export const getClinicalInsights = async (range: Range) =>
  (await api.get<ClinicalInsights>("/records/stats/clinical", { params: range })).data;
export const getStaffStats = async () => (await api.get<StaffStats>("/staff/stats")).data;
export const getFileStats = async (range: Range) =>
  (await api.get<FileStats>("/files/stats", { params: range })).data;
export const getHistoryStats = async (range: Range) =>
  (await api.get<HistoryStats>("/history/stats", { params: range })).data;

// ─── Layout (configurations-service) ───────────────────────────────
export type WidgetSize = "s" | "m" | "l" | "xl" | "full";
export type DashboardPeriod = "7d" | "30d" | "90d" | "365d";

export interface SavedWidget {
  id: string;
  size: WidgetSize;
  hidden: boolean;
}

export interface DashboardSettings {
  widgets: SavedWidget[] | null; // null = the default layout
  period: DashboardPeriod | null; // null = 30 days
  updatedAt: string | null;
}

export type DashboardSettingsPatch = Partial<
  Pick<DashboardSettings, "widgets" | "period">
>;

export const getDashboardSettings = async () =>
  (await api.get<DashboardSettings>("/configurations/dashboard")).data;
export const updateDashboardSettings = async (patch: DashboardSettingsPatch) =>
  (await api.patch<DashboardSettings>("/configurations/dashboard", patch)).data;
export const resetDashboardSettings = async () => {
  await api.delete("/configurations/dashboard");
};
