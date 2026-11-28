import { api } from "@lib/api/client";

export type ServiceCategory = "CONSULTATION" | "LAB_TEST" | "OTHER";
export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "CONSULTATION",
  "LAB_TEST",
  "OTHER",
];

// One priced service of the price list (billing-service)
export interface CatalogService {
  code: string;
  name: string;
  nameAz: string | null;
  nameRu: string | null;
  category: ServiceCategory;
  // exact decimal as text: "12.00"
  price: string;
  currency: "AZN";
  isActive: boolean;
  // automatic billing falls back to it; can't be switched off
  isFallback: boolean;
  updatedByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogQuery {
  search?: string;
  category?: ServiceCategory;
  status?: "active" | "inactive";
}

export interface NewService {
  code: string;
  name: string;
  nameAz?: string | null;
  nameRu?: string | null;
  price: number;
}

export type ServiceChanges = Partial<
  Pick<NewService, "name" | "nameAz" | "nameRu" | "price"> & { isActive: boolean }
>;

export async function listCatalog(query: CatalogQuery): Promise<CatalogService[]> {
  const { data } = await api.get<CatalogService[]>("/service-catalog", { params: query });
  return data;
}

// The category follows the code (CONSULT-… / LAB-… / anything else)
export async function createService(body: NewService): Promise<CatalogService> {
  const { data } = await api.post<CatalogService>("/service-catalog", body);
  return data;
}

export async function updateService(
  code: string,
  changes: ServiceChanges,
): Promise<CatalogService> {
  const { data } = await api.patch<CatalogService>(
    `/service-catalog/${encodeURIComponent(code)}`,
    changes,
  );
  return data;
}

// Same rule as the server: which category a code gets
export function categoryOf(code: string): ServiceCategory {
  if (code.startsWith("LAB-")) return "LAB_TEST";
  if (/^(CONSULT|FOLLOWUP|CHECKUP)-/.test(code)) return "CONSULTATION";
  return "OTHER";
}

export const SERVICE_CODE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;
