import { api } from "@lib/api/client";
import type { AppointmentType } from "@features/appointments/services/appointmentsService";

export type EncounterStatus = "OPEN" | "CLOSED";

// One doctor visit (medical-record-service). Patient, doctor and
// department are snapshots taken from the appointment when it started.
export interface Encounter {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  appointmentType: AppointmentType;
  status: EncounterStatus;
  chiefComplaint: string | null;
  examinationNotes: string | null;
  treatmentPlan: string | null;
  followUpInDays: number | null;
  startedAt: string;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // newest first
  vitals: VitalSigns[];
  // primary first, then in the order added
  diagnoses: Diagnosis[];
}

export const VITAL_KEYS = [
  "temperatureC",
  "systolicBp",
  "diastolicBp",
  "heartRate",
  "respiratoryRate",
  "oxygenSaturation",
  "weightKg",
  "heightCm",
] as const;
export type VitalKey = (typeof VITAL_KEYS)[number];
export type VitalValues = Partial<Record<VitalKey, number>>;

// One set of measurements; BMI is computed by the server
export interface VitalSigns extends Record<VitalKey, number | null> {
  id: string;
  bmi: number | null;
  recordedBy: string;
  recordedByName: string;
  recordedAt: string;
}

export type DiagnosisType = "PRIMARY" | "SECONDARY";

export interface Diagnosis {
  id: string;
  // null = an uncoded (free-text) diagnosis, always secondary
  icd10Code: string | null;
  // the names in the ICD-10 list; description = the doctor's wording
  icd10TitleEn: string | null;
  icd10TitleAz: string | null;
  icd10TitleRu: string | null;
  description: string;
  type: DiagnosisType;
  notes: string | null;
  createdAt: string;
}

// One entry of the ICD-10 catalogue (titleEn = the official title)
export interface Icd10Code {
  code: string;
  titleEn: string;
  titleAz: string | null;
  titleRu: string | null;
  // false = machine-translated, not yet checked by an admin
  titleAzVerified: boolean;
  titleRuVerified: boolean;
  synonyms: string[];
  chapter: string;
  chapterNo: number | null;
  isLeaf: boolean;
  isActive: boolean;
  updatedAt: string | null;
  updatedByName: string | null;
}

// The doctor's notes; null clears a field
export interface EncounterNotes {
  chiefComplaint?: string | null;
  examinationNotes?: string | null;
  treatmentPlan?: string | null;
  followUpInDays?: number | null;
}

// "Start visit" on a checked-in appointment. Pressing it again returns
// the visit already open for that appointment.
export async function startEncounter(appointmentId: string): Promise<Encounter> {
  const { data } = await api.post<Encounter>("/encounters", { appointmentId });
  return data;
}

export async function getEncounter(id: string): Promise<Encounter> {
  const { data } = await api.get<Encounter>(`/encounters/${id}`);
  return data;
}

export async function updateEncounter(
  id: string,
  notes: EncounterNotes,
): Promise<Encounter> {
  const { data } = await api.patch<Encounter>(`/encounters/${id}`, notes);
  return data;
}

export async function closeEncounter(id: string): Promise<Encounter> {
  const { data } = await api.patch<Encounter>(`/encounters/${id}/close`);
  return data;
}

// The visit's doctor or a nurse; at least one value
export async function recordVitals(id: string, values: VitalValues): Promise<Encounter> {
  const { data } = await api.post<Encounter>(`/encounters/${id}/vitals`, values);
  return data;
}

// A code (without a type the first one becomes primary) or, when nothing
// fits, free text (an uncoded diagnosis, always secondary)
export type NewDiagnosis = { icd10Code: string } | { description: string };

export async function addDiagnosis(id: string, body: NewDiagnosis): Promise<Encounter> {
  const { data } = await api.post<Encounter>(`/encounters/${id}/diagnoses`, body);
  return data;
}

export async function updateDiagnosis(
  id: string,
  diagnosisId: string,
  body: { type?: DiagnosisType; description?: string; notes?: string | null },
): Promise<Encounter> {
  const { data } = await api.patch<Encounter>(
    `/encounters/${id}/diagnoses/${diagnosisId}`,
    body,
  );
  return data;
}

export async function removeDiagnosis(
  id: string,
  diagnosisId: string,
): Promise<Encounter> {
  const { data } = await api.delete<Encounter>(
    `/encounters/${id}/diagnoses/${diagnosisId}`,
  );
  return data;
}

// Code prefix, any name or synonym, or something close (typos); active,
// specific codes only; top 20
export async function searchIcd10(search: string): Promise<Icd10Code[]> {
  const { data } = await api.get<Icd10Code[]>("/icd10", { params: { search } });
  return data;
}

// What the signed-in doctor diagnosed most in the last year
export async function frequentIcd10(): Promise<(Icd10Code & { uses: number })[]> {
  const { data } = await api.get<(Icd10Code & { uses: number })[]>("/icd10/frequent");
  return data;
}
