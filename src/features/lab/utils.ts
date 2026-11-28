import type { LabOrder, LabParameter, LabResult, LabTest } from "./services/labService";

type Names = { nameAz: string | null; nameRu: string | null };

const local = (names: Names, fallback: string, language: string) => {
  if (language.startsWith("az")) return names.nameAz ?? fallback;
  if (language.startsWith("ru")) return names.nameRu ?? fallback;
  return fallback;
};

export const testName = (t: LabTest, language: string) => local(t, t.name, language);

export const orderTestName = (o: LabOrder, language: string) =>
  local({ nameAz: o.testNameAz, nameRu: o.testNameRu }, o.testName, language);

export const parameterName = (p: LabParameter | LabResult, language: string) =>
  local(p, p.nameEn, language);

// "4.5–11.0", "< 5.2", "> 1.0" in the parameter's decimals
export function rangeText(
  low: number | null,
  high: number | null,
  decimals: number,
): string {
  const f = (n: number) => n.toFixed(decimals);
  if (low !== null && high !== null) return `${f(low)}–${f(high)}`;
  if (high !== null) return `≤ ${f(high)}`;
  if (low !== null) return `≥ ${f(low)}`;
  return "—";
}

export function flagOf(
  value: number | null,
  low: number | null,
  high: number | null,
): "LOW" | "HIGH" | null {
  if (value === null) return null;
  if (low !== null && value < low) return "LOW";
  if (high !== null && value > high) return "HIGH";
  return null;
}
