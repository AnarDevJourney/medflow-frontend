import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appointmentsKey } from "@features/appointments/hooks/useAppointments";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import { bodyMapKey } from "@features/records/hooks/useRecords";
import {
  addBodyFinding,
  addDiagnosis,
  cancelPrescription,
  closeEncounter,
  createLabOrders,
  createPrescription,
  frequentIcd10,
  frequentMedications,
  getEncounter,
  recordVitals,
  removeBodyFinding,
  removeDiagnosis,
  searchIcd10,
  searchMedications,
  startEncounter,
  updateBodyFinding,
  updateDiagnosis,
  updateEncounter,
  type BodyFindingChange,
  type DiagnosisType,
  type Encounter,
  type EncounterNotes,
  type NewBodyFinding,
  type NewDiagnosis,
  type NewPrescription,
  type VitalValues,
} from "../services/encountersService";

export const encountersKey = ["encounters"] as const;

export function useEncounter(id: string | undefined) {
  return useQuery({
    queryKey: [...encountersKey, "one", id],
    queryFn: () => getEncounter(id!),
    enabled: Boolean(id),
    // An open visit is shared (a nurse may add vitals meanwhile)
    refetchInterval: (query) => (query.state.data?.status === "OPEN" ? 20_000 : false),
  });
}

// ICD-10 autocomplete, 250 ms after the last key
export function useIcd10Search(text: string, enabled: boolean) {
  const search = useDebouncedValue(text.trim(), 250);
  return useQuery({
    queryKey: ["icd10", search],
    queryFn: () => searchIcd10(search),
    enabled: enabled && search.length > 0,
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
  });
}

// The doctor's most used codes (shown before anything is typed)
export function useFrequentIcd10(enabled: boolean) {
  return useQuery({
    queryKey: ["icd10", "frequent"],
    queryFn: frequentIcd10,
    enabled,
    staleTime: 60_000,
  });
}

// Medication autocomplete, 250 ms after the last key
export function useMedicationSearch(text: string, enabled: boolean) {
  const search = useDebouncedValue(text.trim(), 250);
  return useQuery({
    queryKey: ["medications", search],
    queryFn: () => searchMedications(search),
    enabled: enabled && search.length > 0,
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
  });
}

// The doctor's most prescribed drugs (shown before anything is typed)
export function useFrequentMedications(enabled: boolean) {
  return useQuery({
    queryKey: ["medications", "frequent"],
    queryFn: frequentMedications,
    enabled,
    staleTime: 60_000,
  });
}

// The appointment's status follows the visit through Kafka (IN_PROGRESS,
// COMPLETED) — refresh now and once more a moment later
function useRefreshAppointmentsSoon() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: appointmentsKey });
    window.setTimeout(
      () => void queryClient.invalidateQueries({ queryKey: appointmentsKey }),
      1500,
    );
  };
}

export function useEncounterActions() {
  const queryClient = useQueryClient();
  const refreshAppointments = useRefreshAppointmentsSoon();
  const store = (encounter: Encounter) =>
    queryClient.setQueryData([...encountersKey, "one", encounter.id], encounter);

  const start = useMutation({
    mutationFn: startEncounter,
    onSuccess: (encounter) => {
      store(encounter);
      refreshAppointments();
    },
  });
  const update = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: EncounterNotes }) =>
      updateEncounter(id, notes),
    onSuccess: store,
  });
  const close = useMutation({
    mutationFn: closeEncounter,
    onSuccess: (encounter) => {
      store(encounter);
      refreshAppointments();
    },
  });
  // Every write in a visit answers with the whole visit
  const vitals = useMutation({
    mutationFn: ({ id, values }: { id: string; values: VitalValues }) =>
      recordVitals(id, values),
    onSuccess: store,
  });
  const addDx = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & NewDiagnosis) =>
      addDiagnosis(id, body),
    onSuccess: (encounter) => {
      store(encounter);
      void queryClient.invalidateQueries({ queryKey: ["icd10", "frequent"] });
    },
  });
  const updateDx = useMutation({
    mutationFn: ({
      id,
      diagnosisId,
      ...body
    }: {
      id: string;
      diagnosisId: string;
      type?: DiagnosisType;
      description?: string;
      notes?: string | null;
    }) => updateDiagnosis(id, diagnosisId, body),
    onSuccess: store,
  });
  const removeDx = useMutation({
    mutationFn: ({ id, diagnosisId }: { id: string; diagnosisId: string }) =>
      removeDiagnosis(id, diagnosisId),
    onSuccess: store,
  });
  const addRx = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & NewPrescription) =>
      createPrescription(id, body),
    onSuccess: (encounter) => {
      store(encounter);
      void queryClient.invalidateQueries({ queryKey: ["medications", "frequent"] });
    },
  });
  const cancelRx = useMutation({
    mutationFn: ({ id, prescriptionId }: { id: string; prescriptionId: string }) =>
      cancelPrescription(id, prescriptionId),
    onSuccess: (encounter) => {
      store(encounter);
      void queryClient.invalidateQueries({ queryKey: ["medications", "frequent"] });
    },
  });
  const addLab = useMutation({
    mutationFn: ({
      id,
      ...body
    }: { id: string } & Parameters<typeof createLabOrders>[1]) =>
      createLabOrders(id, body),
    onSuccess: store,
  });
  // the patient's body map over visits (medical history) changes too
  const storeFinding = (encounter: Encounter) => {
    store(encounter);
    void queryClient.invalidateQueries({ queryKey: bodyMapKey(encounter.patientId) });
  };
  const addFinding = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & NewBodyFinding) =>
      addBodyFinding(id, body),
    onSuccess: storeFinding,
  });
  const updateFinding = useMutation({
    mutationFn: ({
      id,
      findingId,
      ...body
    }: { id: string; findingId: string } & BodyFindingChange) =>
      updateBodyFinding(id, findingId, body),
    onSuccess: storeFinding,
  });
  const removeFinding = useMutation({
    mutationFn: ({ id, findingId }: { id: string; findingId: string }) =>
      removeBodyFinding(id, findingId),
    onSuccess: storeFinding,
  });

  return {
    start,
    update,
    close,
    vitals,
    addFinding,
    updateFinding,
    removeFinding,
    addDx,
    updateDx,
    removeDx,
    addRx,
    cancelRx,
    addLab,
  };
}
