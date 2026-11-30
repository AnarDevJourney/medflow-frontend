import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { encountersKey } from "@features/encounters/hooks/useEncounters";
import {
  cancelLabOrder,
  setResultFile,
  collectSample,
  enterResult,
  getLabQueue,
  listLabTests,
  type LabResultInput,
} from "../services/labService";

export const labKey = ["lab"] as const;

export function useLabTests(enabled = true) {
  return useQuery({
    queryKey: [...labKey, "tests"],
    queryFn: listLabTests,
    enabled,
    staleTime: 10 * 60_000,
  });
}

// Live through the lab-queue:updated socket event; a slow poll as a net
export function useLabQueue(departmentId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...labKey, "queue", departmentId ?? "all"],
    queryFn: () => getLabQueue(departmentId),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useLabActions() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [...labKey, "queue"] });
    void queryClient.invalidateQueries({ queryKey: encountersKey });
  };
  const collect = useMutation({ mutationFn: collectSample, onSuccess: refresh });
  const result = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & LabResultInput) =>
      enterResult(id, body),
    onSuccess: refresh,
  });
  const cancel = useMutation({ mutationFn: cancelLabOrder, onSuccess: refresh });
  const resultFile = useMutation({
    mutationFn: ({ id, fileId }: { id: string; fileId: string | null }) =>
      setResultFile(id, fileId),
    onSuccess: refresh,
  });
  return { collect, result, cancel, resultFile };
}
