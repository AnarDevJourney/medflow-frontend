import type { VitalKey, VitalSigns } from "../services/encountersService";

// How far a value is from the adult normal range. The server only rejects
// impossible values; flagging is the UI's job (DOC 6.3 step 6).
export type VitalLevel = "normal" | "warn" | "danger";

const band = (
  value: number,
  [dangerLow, warnLow, warnHigh, dangerHigh]: [number, number, number, number],
): VitalLevel =>
  value < dangerLow || value > dangerHigh
    ? "danger"
    : value < warnLow || value > warnHigh
      ? "warn"
      : "normal";

// [danger below, warn below, warn above, danger above]
const RANGES: Partial<Record<VitalKey | "bmi", [number, number, number, number]>> = {
  temperatureC: [35, 36, 37.5, 38.9],
  systolicBp: [80, 90, 139, 179],
  diastolicBp: [50, 60, 89, 119],
  heartRate: [40, 60, 100, 130],
  respiratoryRate: [8, 12, 20, 30],
  oxygenSaturation: [90, 95, 100, 100],
  bmi: [16, 18.5, 24.9, 29.9],
};

export function levelOf(key: VitalKey | "bmi", value: number | null): VitalLevel | null {
  const range = RANGES[key];
  if (value === null || !range) return null;
  return band(value, range);
}

// Blood pressure is one reading: the worse of its two numbers
export function bpLevel(systolic: number | null, diastolic: number | null) {
  const levels = [levelOf("systolicBp", systolic), levelOf("diastolicBp", diastolic)];
  if (levels.includes("danger")) return "danger";
  if (levels.includes("warn")) return "warn";
  return levels.includes("normal") ? "normal" : null;
}

export type BmiCategory = "under" | "normal" | "over" | "obese";

export function bmiCategory(bmi: number | null): BmiCategory | null {
  if (bmi === null) return null;
  if (bmi < 18.5) return "under";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "over";
  return "obese";
}

// Same formula as the database column (shown live in the form)
export function bmiOf(weightKg?: number | null, heightCm?: number | null) {
  if (!weightKg || !heightCm) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

// The tiles of the latest set, in the order a clinician reads them
export type VitalTile =
  | "temperatureC"
  | "bp"
  | "heartRate"
  | "respiratoryRate"
  | "oxygenSaturation"
  | "weightKg"
  | "heightCm"
  | "bmi";
export const TILES: VitalTile[] = [
  "bp",
  "heartRate",
  "temperatureC",
  "oxygenSaturation",
  "respiratoryRate",
  "weightKg",
  "heightCm",
  "bmi",
];

export const UNIT: Record<VitalTile, string> = {
  temperatureC: "°C",
  bp: "mmHg",
  heartRate: "/min",
  respiratoryRate: "/min",
  oxygenSaturation: "%",
  weightKg: "kg",
  heightCm: "cm",
  bmi: "kg/m²",
};

// A comparable number per tile (BP compares the systolic)
export function tileValue(set: VitalSigns, tile: VitalTile): number | null {
  if (tile === "bp") return set.systolicBp;
  return set[tile];
}

export function tileLevel(set: VitalSigns, tile: VitalTile): VitalLevel | null {
  if (tile === "bp") return bpLevel(set.systolicBp, set.diastolicBp);
  if (tile === "weightKg" || tile === "heightCm") return null;
  return levelOf(tile, set[tile]);
}

export function formatTile(
  set: VitalSigns,
  tile: VitalTile,
  locale: string,
): string | null {
  const fmt = (n: number, digits = 1) =>
    n.toLocaleString(locale, { maximumFractionDigits: digits });
  if (tile === "bp") {
    if (set.systolicBp === null && set.diastolicBp === null) return null;
    return `${set.systolicBp ?? "—"}/${set.diastolicBp ?? "—"}`;
  }
  const value = set[tile];
  return value === null ? null : fmt(value, tile === "weightKg" ? 2 : 1);
}
