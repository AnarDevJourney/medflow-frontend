import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appointmentsKey } from "@features/appointments/hooks/useAppointments";
import {
  closeEncounter,
  getEncounter,
  startEncounter,
  updateEncounter,
  type Encounter,
  type EncounterNotes,
} from "../services/encountersService";

export const encountersKey = ["encounters"] as const;

export function useEncounter(id: string | undefined) {
  return useQuery({
    queryKey: [...encountersKey, "one", id],
    queryFn: () => getEncounter(id!),
    enabled: Boolean(id),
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
  return { start, update, close };
}
