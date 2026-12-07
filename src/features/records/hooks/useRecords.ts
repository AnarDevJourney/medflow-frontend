import { useQuery } from "@tanstack/react-query";
import {
  getActiveMedications,
  getBodyMap,
  getLabResults,
  getLabStats,
  getTimeline,
  getTopDiagnoses,
  getVitals,
} from "../services/recordsService";

// Under ["encounters"] so a write in a visit (and a lab result arriving
// over the socket) refreshes the history too
const key = (patientId: string | undefined, part: string) =>
  ["encounters", "records", patientId, part] as const;

export const bodyMapKey = (patientId: string | undefined) => key(patientId, "body-map");

export function usePatientBodyMap(patientId: string | undefined) {
  return useQuery({
    queryKey: bodyMapKey(patientId),
    queryFn: () => getBodyMap(patientId!),
    enabled: Boolean(patientId),
  });
}

export function usePatientTimeline(patientId: string | undefined) {
  return useQuery({
    queryKey: key(patientId, "timeline"),
    queryFn: () => getTimeline(patientId!),
    enabled: Boolean(patientId),
  });
}

export function usePatientVitals(patientId: string | undefined) {
  return useQuery({
    queryKey: key(patientId, "vitals"),
    queryFn: () => getVitals(patientId!),
    enabled: Boolean(patientId),
  });
}

export function usePatientLabResults(patientId: string | undefined) {
  return useQuery({
    queryKey: key(patientId, "labs"),
    queryFn: () => getLabResults(patientId!),
    enabled: Boolean(patientId),
  });
}

export function useActiveMedications(patientId: string | undefined) {
  return useQuery({
    queryKey: key(patientId, "medications"),
    queryFn: () => getActiveMedications(patientId!),
    enabled: Boolean(patientId),
  });
}

export function useTopDiagnoses(from: string, to: string) {
  return useQuery({
    queryKey: ["records", "stats", "top-diagnoses", from, to],
    queryFn: () => getTopDiagnoses(from, to),
    staleTime: 60_000,
  });
}

export function useLabStats(departmentId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["lab", "stats", departmentId ?? "all"],
    queryFn: () => getLabStats(departmentId),
    enabled,
    refetchInterval: 60_000,
  });
}
