import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { EVENT_TYPES, ENTITY_TYPES } from "@features/history/services/historyService";
import type { ExportResource } from "./services/exportsService";

// One column a user can put in the file. `table` = the table column it
// belongs to: a column visible in the table is ticked by default, in the
// table's order (one table column may bring several, e.g. patient + MRN).
// Keys match the owning service's export source (backend *.export.ts).
export interface ExportColumnOption {
  key: string;
  header: string;
  labels?: Record<string, string>;
  table?: string;
}

interface ColumnSpec {
  key: string;
  table?: string;
  labels?: (t: TFunction) => Record<string, string>;
}

// { CODE: translated } for every key under an i18n object
const labelsUnder =
  (prefix: string) =>
  (t: TFunction): Record<string, string> => {
    const group = t(prefix, { returnObjects: true }) as unknown;
    if (!group || typeof group !== "object") return {};
    return Object.fromEntries(
      Object.keys(group as object).map((code) => [code, t(`${prefix}.${code}`)]),
    );
  };

const activeLabels =
  (prefix: string) =>
  (t: TFunction): Record<string, string> => ({
    ACTIVE: t(`${prefix}.active`),
    INACTIVE: t(`${prefix}.inactive`),
  });

const roleLabels = labelsUnder("roles");

const COLUMNS: Record<ExportResource, ColumnSpec[]> = {
  patients: [
    { key: "name", table: "name" },
    { key: "firstName" },
    { key: "lastName" },
    { key: "fatherName" },
    { key: "mrn", table: "mrn" },
    { key: "age", table: "age" },
    { key: "dateOfBirth", table: "age" },
    { key: "gender", table: "gender", labels: labelsUnder("patients.gender") },
    { key: "phone", table: "phone" },
    { key: "finCode", table: "finCode" },
    { key: "bloodType", table: "bloodType" },
    { key: "email", table: "email" },
    { key: "address" },
    { key: "emergencyContactName" },
    { key: "emergencyContactPhone" },
    { key: "status", table: "status", labels: activeLabels("patients.status") },
    { key: "createdAt", table: "createdAt" },
  ],
  appointments: [
    { key: "startsAt", table: "startsAt" },
    { key: "endsAt" },
    { key: "patient", table: "patient" },
    { key: "mrn", table: "patient" },
    { key: "phone", table: "phone" },
    { key: "doctor", table: "doctor" },
    { key: "department", table: "doctor" },
    { key: "type", table: "type", labels: labelsUnder("appointments.types") },
    { key: "status", table: "status", labels: labelsUnder("appointmentStatus") },
    { key: "reason", table: "reason" },
    { key: "checkedInAt" },
    { key: "createdAt", table: "createdAt" },
  ],
  invoices: [
    { key: "number", table: "number" },
    { key: "patient", table: "patient" },
    { key: "mrn", table: "patient" },
    { key: "visit", table: "visit" },
    { key: "department" },
    { key: "doctor" },
    { key: "subtotal" },
    { key: "discount" },
    { key: "total", table: "total" },
    { key: "paid", table: "total" },
    { key: "balance", table: "balance" },
    { key: "status", table: "status", labels: labelsUnder("invoices.status") },
    { key: "overdue", table: "dueDate" },
    { key: "issuedAt" },
    { key: "dueDate", table: "dueDate" },
    { key: "createdAt", table: "createdAt" },
  ],
  prices: [
    { key: "name", table: "name" },
    { key: "code", table: "name" },
    { key: "nameEn" },
    { key: "nameAz" },
    { key: "nameRu" },
    { key: "category", table: "category", labels: labelsUnder("prices.categories") },
    { key: "price", table: "price" },
    { key: "status", table: "status", labels: activeLabels("prices.status") },
    { key: "updatedBy", table: "updatedAt" },
    { key: "updatedAt", table: "updatedAt" },
  ],
  staff: [
    { key: "name", table: "name" },
    { key: "firstName" },
    { key: "lastName" },
    { key: "email", table: "email" },
    { key: "role", table: "role", labels: roleLabels },
    { key: "department", table: "department" },
    { key: "title", table: "title" },
    { key: "specialization", table: "title" },
    { key: "licenseNumber" },
    { key: "status", table: "status", labels: labelsUnder("userStatus") },
    { key: "phone", table: "phone" },
    { key: "hireDate", table: "hireDate" },
    { key: "createdAt", table: "createdAt" },
  ],
  history: [
    { key: "occurredAt", table: "occurredAt" },
    { key: "actor", table: "actor" },
    { key: "actorRole", table: "actorRole", labels: roleLabels },
    {
      key: "eventType",
      table: "eventType",
      labels: (t) =>
        Object.fromEntries(
          EVENT_TYPES.map((code) => [
            code,
            t(`history.eventTypes.${code}`, { defaultValue: code }),
          ]),
        ),
    },
    { key: "summary", table: "summary" },
    {
      key: "entityType",
      table: "entityType",
      labels: (t) =>
        Object.fromEntries(
          ENTITY_TYPES.map((code) => [
            code,
            t(`history.entities.${code}`, { defaultValue: code }),
          ]),
        ),
    },
    { key: "source", table: "source", labels: labelsUnder("history.sources") },
  ],
};

// The worksheet's name = the page's name in the user's language
const SHEET_KEY: Record<ExportResource, string> = {
  patients: "nav.patients",
  appointments: "nav.appointments",
  invoices: "nav.invoices",
  prices: "nav.prices",
  staff: "nav.staff",
  history: "nav.history",
};

// Translated columns of one resource (headers and enum values in the
// user's language — the file shows them as they are)
export function useExportColumns(resource: ExportResource) {
  const { t, i18n } = useTranslation();
  return useMemo(() => {
    const columns: ExportColumnOption[] = COLUMNS[resource].map((spec) => ({
      key: spec.key,
      header: t(`exports.columns.${resource}.${spec.key}`),
      labels: spec.labels?.(t),
      table: spec.table,
    }));
    return { columns, sheetName: t(SHEET_KEY[resource]) };
    // i18n.language: new texts after a language switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource, t, i18n.language]);
}
