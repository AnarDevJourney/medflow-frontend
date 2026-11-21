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
