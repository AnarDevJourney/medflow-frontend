import { api } from "@lib/api/client";
import type { LabOrder, LabPriority } from "@features/lab/services/labService";
import type { AppointmentType } from "@features/appointments/services/appointmentsService";
import type {
  BodyPoint,
  BodyRegion,
  BodySide,
  BodySurface,
  FindingSeverity,
  FindingType,
} from "@features/anatomy";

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
  // marks on the body map, in the order added
  bodyFindings: BodyFinding[];
  // primary first, then in the order added
  diagnoses: Diagnosis[];
  // newest first, cancelled ones too
  prescriptions: Prescription[];
  // newest first, cancelled ones too
  labOrders: LabOrder[];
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
  // ICD-10 chapter 1–22 (the organ model falls back to it)
  icd10ChapterNo: number | null;
  description: string;
  type: DiagnosisType;
  notes: string | null;
  createdAt: string;
}

// A mark on the body map. point = where on the 3D model (null when it was
// marked on the 2D diagram or from the list).
export interface BodyFinding {
  id: string;
  region: BodyRegion;
  side: BodySide;
  surface: BodySurface;
  findingType: FindingType;
  severity: FindingSeverity;
  painScore: number | null;
  note: string | null;
  point: BodyPoint | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewBodyFinding {
  region: BodyRegion;
  side: BodySide;
  surface: BodySurface;
  findingType: FindingType;
  severity: FindingSeverity;
  painScore?: number | null;
  note?: string | null;
  point?: BodyPoint | null;
}

// The place never changes: moving a mark = delete + add
export type BodyFindingChange = Partial<
  Pick<NewBodyFinding, "findingType" | "severity" | "painScore" | "note">
>;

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

export type MedicationForm =
  | "TABLET"
  | "CAPSULE"
  | "SYRUP"
  | "SUSPENSION"
  | "SOLUTION"
  | "POWDER"
  | "INJECTION"
  | "DROPS"
  | "EYE_DROPS"
  | "NASAL_SPRAY"
  | "INHALER"
  | "NEBULIZER"
  | "CREAM"
  | "OINTMENT"
  | "GEL"
  | "SUPPOSITORY";

export const MEDICATION_ROUTES = [
  "ORAL",
  "IV",
  "IM",
  "SC",
  "TOPICAL",
  "INHALATION",
  "OTHER",
] as const;
export type MedicationRoute = (typeof MEDICATION_ROUTES)[number];

// A drug of the catalogue in one form; the defaults fill a new line
export interface Medication {
  id: string;
  // international name ("Amoxicillin"), printed on the prescription
  name: string;
  nameAz: string | null;
  nameRu: string | null;
  brandNames: string[];
  drugClass: string;
  allergyGroups: string[];
  form: MedicationForm;
  defaultDosage: string | null;
  defaultRoute: MedicationRoute;
  // null = as needed
  defaultTimesPerDay: number | null;
  defaultDurationDays: number | null;
  isActive: boolean;
}

export type PrescriptionStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface PrescriptionItem {
  id: string;
  // null = typed by hand
  medicationId: string | null;
  medicationName: string;
  medicationNameAz: string | null;
  medicationNameRu: string | null;
  drugClass: string | null;
  form: MedicationForm | null;
  dosage: string;
  frequency: string;
  route: MedicationRoute;
  durationDays: number;
  instructions: string | null;
}

export interface Prescription {
  id: string;
  status: PrescriptionStatus;
  notes: string | null;
  // the doctor confirmed an allergy warning (audit)
  allergyWarningAcknowledged: boolean;
  doctorId: string;
  doctorName: string;
  createdAt: string;
  cancelledAt: string | null;
  items: PrescriptionItem[];
}

export interface NewPrescriptionItem {
  medicationId?: string;
  medicationName?: string;
  dosage: string;
  frequency: string;
  route?: MedicationRoute;
  durationDays: number;
  instructions?: string | null;
}

export interface NewPrescription {
  items: NewPrescriptionItem[];
  notes?: string | null;
  acknowledgeAllergyWarning?: boolean;
}

// 422 ALLERGY_WARNING details.matches
export interface AllergyMatch {
  medication: string;
  allergen: string;
  severity: "MILD" | "MODERATE" | "SEVERE";
  reaction: string | null;
  reason: "NAME" | "GROUP";
  group: string | null;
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

export async function addBodyFinding(
  id: string,
  body: NewBodyFinding,
): Promise<Encounter> {
  const { data } = await api.post<Encounter>(`/encounters/${id}/body-findings`, body);
  return data;
}

export async function updateBodyFinding(
  id: string,
  findingId: string,
  body: BodyFindingChange,
): Promise<Encounter> {
  const { data } = await api.patch<Encounter>(
    `/encounters/${id}/body-findings/${findingId}`,
    body,
  );
  return data;
}

export async function removeBodyFinding(
  id: string,
  findingId: string,
): Promise<Encounter> {
  const { data } = await api.delete<Encounter>(
    `/encounters/${id}/body-findings/${findingId}`,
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

// Checked against the patient's drug allergies first: a match answers
// 422 ALLERGY_WARNING {matches} until resent with acknowledgeAllergyWarning
export async function createPrescription(
  id: string,
  body: NewPrescription,
): Promise<Encounter> {
  const { data } = await api.post<Encounter>(`/encounters/${id}/prescriptions`, body);
  return data;
}

export async function cancelPrescription(
  id: string,
  prescriptionId: string,
): Promise<Encounter> {
  const { data } = await api.patch<Encounter>(
    `/encounters/${id}/prescriptions/${prescriptionId}/cancel`,
  );
  return data;
}

// Any name, brand or a close spelling; active drugs only; top 20
export async function searchMedications(search: string): Promise<Medication[]> {
  const { data } = await api.get<Medication[]>("/medications", { params: { search } });
  return data;
}

// What the signed-in doctor prescribed most in the last year
export async function frequentMedications(): Promise<(Medication & { uses: number })[]> {
  const { data } = await api.get<(Medication & { uses: number })[]>(
    "/medications/frequent",
  );
  return data;
}

// One order per test, same priority and notes
export async function createLabOrders(
  id: string,
  body: { testCodes: string[]; priority: LabPriority; clinicalNotes?: string | null },
): Promise<Encounter> {
  const { data } = await api.post<Encounter>(`/encounters/${id}/lab-orders`, body);
  return data;
}
