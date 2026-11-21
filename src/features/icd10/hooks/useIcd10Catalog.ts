import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  listCatalog,
  updateIcd10,
  type CatalogQuery,
  type Icd10Changes,
} from "../services/icd10Service";

export const icd10Key = ["icd10"] as const;

export function useIcd10Catalog(query: CatalogQuery) {
  return useQuery({
    queryKey: [...icd10Key, "catalog", query],
    queryFn: () => listCatalog(query),
    placeholderData: keepPreviousData,
  });
}

// After a change the catalogue and the doctors' searches refresh
export function useUpdateIcd10() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, changes }: { code: string; changes: Icd10Changes }) =>
      updateIcd10(code, changes),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: icd10Key }),
  });
}
