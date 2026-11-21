import { api } from "@lib/api/client";
import type { Paginated } from "@models/api";
import type { Icd10Code } from "@features/encounters/services/encountersService";

export type { Icd10Code };

export type CatalogStatus = "active" | "inactive" | "all";

export interface CatalogQuery {
  page: number;
  limit: number;
  search?: string;
  chapterNo?: number;
  status?: CatalogStatus;
  named?: boolean;
  // machine translations nobody has checked yet
  unverified?: boolean;
}

// What an admin can change: never the code or its official title
export interface Icd10Changes {
  isActive?: boolean;
  titleAz?: string | null;
  titleRu?: string | null;
  titleAzVerified?: boolean;
  titleRuVerified?: boolean;
  synonyms?: string[];
}

// The ICD-10 catalogue (~12 000 codes), by code
export async function listCatalog(query: CatalogQuery): Promise<Paginated<Icd10Code>> {
  const { data } = await api.get<Paginated<Icd10Code>>("/icd10/catalog", {
    params: query,
  });
  return data;
}

export async function updateIcd10(
  code: string,
  changes: Icd10Changes,
): Promise<Icd10Code> {
  const { data } = await api.patch<Icd10Code>(
    `/icd10/${encodeURIComponent(code)}`,
    changes,
  );
  return data;
}
