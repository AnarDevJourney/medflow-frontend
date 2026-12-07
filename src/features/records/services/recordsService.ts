import { api } from "@lib/api/client";
import type {
  MedicationForm,
  VitalSigns,
} from "@features/encounters/services/encountersService";
import type { LabOrder } from "@features/lab/services/labService";
import type { BodyFinding } from "@features/encounters/services/encountersService";
import type { BodyRegion, BodySide } from "@features/anatomy";

// One visit of the patient's medical history
export interface TimelineEntry {
  id: string;
  appointmentType: string;
  status: "OPEN" | "CLOSED";
  startedAt: string;
  closedAt: string | null;
  doctorName: string;
  departmentName: string;
  chiefComplaint: string | null;
  followUpInDays: number | null;
  primaryDiagnosis: {
    icd10Code: string | null;
    description: string;
    titleEn: string | null;
    titleAz: string | null;
    titleRu: string | null;
  } | null;
  diagnosisCount: number;
  prescriptionCount: number;
  labOrderCount: number;
  abnormalLabCount: number;
}

export type VitalPoint = VitalSigns & { encounterId: string };

// A drug the patient is taking now
export interface ActiveMedication {
  prescriptionId: string;
  encounterId: string;
  itemId: string;
  medicationId: string | null;
  medicationName: string;
  medicationNameAz: string | null;
  medicationNameRu: string | null;
  drugClass: string | null;
  form: MedicationForm | null;
  dosage: string;
  frequency: string;
  route: string;
  durationDays: number;
  instructions: string | null;
  doctorName: string;
  startedAt: string;
  endsAt: string;
}

export interface TopDiagnoses {
  from: string;
  to: string;
  totalVisits: number;
  totalDiagnoses: number;
  items: {
    code: string;
    titleEn: string;
    titleAz: string | null;
    titleRu: string | null;
    count: number;
  }[];
}

export interface LabStats {
  open: { ordered: number; collected: number; urgent: number };
  completedToday: number;
  completed30d: number;
  avgTurnaroundMinutes: number | null;
  abnormalPercent: number | null;
  daily: { date: string; completed: number; abnormal: number }[];
}

const base = (patientId: string) => `/records/patients/${patientId}`;

export async function getTimeline(patientId: string): Promise<TimelineEntry[]> {
  const { data } = await api.get<TimelineEntry[]>(`${base(patientId)}/timeline`);
  return data;
}

// oldest first
export async function getVitals(patientId: string): Promise<VitalPoint[]> {
  const { data } = await api.get<VitalPoint[]>(`${base(patientId)}/vitals`);
  return data;
}

// newest first, not cancelled
export async function getLabResults(patientId: string): Promise<LabOrder[]> {
  const { data } = await api.get<LabOrder[]>(`${base(patientId)}/lab-results`);
  return data;
}

export async function getActiveMedications(
  patientId: string,
): Promise<ActiveMedication[]> {
  const { data } = await api.get<ActiveMedication[]>(`${base(patientId)}/medications`);
  return data;
}

export async function getTopDiagnoses(from: string, to: string): Promise<TopDiagnoses> {
  const { data } = await api.get<TopDiagnoses>("/records/stats/top-diagnoses", {
    params: { from, to },
  });
  return data;
}

export async function getLabStats(departmentId?: string): Promise<LabStats> {
  const { data } = await api.get<LabStats>("/records/stats/lab", {
    params: departmentId ? { departmentId } : {},
  });
  return data;
}

// The body map over all visits (3D phase): one group per region + side,
// places seen in most visits first; findings newest first
export interface BodyMapGroup {
  region: BodyRegion;
  side: BodySide;
  visitCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  findings: (BodyFinding & {
    encounterId: string;
    encounterStartedAt: string;
    doctorName: string;
    departmentName: string;
  })[];
}

export async function getBodyMap(patientId: string): Promise<BodyMapGroup[]> {
  const { data } = await api.get<BodyMapGroup[]>(`/records/patients/${patientId}/body-map`);
  return data;
}
