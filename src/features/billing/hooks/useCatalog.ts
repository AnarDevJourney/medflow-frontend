import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createService,
  listCatalog,
  updateService,
  type CatalogQuery,
  type ServiceChanges,
} from "../services/billingService";

export const catalogKey = ["billing", "catalog"] as const;

export function useCatalog(query: CatalogQuery) {
  return useQuery({
    queryKey: [...catalogKey, query],
    queryFn: () => listCatalog(query),
    placeholderData: (previous) => previous,
  });
}

export function useCatalogActions() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: catalogKey });
  const create = useMutation({ mutationFn: createService, onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ code, ...changes }: { code: string } & ServiceChanges) =>
      updateService(code, changes),
    onSuccess: refresh,
  });
  return { create, update };
}
