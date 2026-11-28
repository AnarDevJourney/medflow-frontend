import type { TFunction } from "i18next";
import type { Medication, PrescriptionItem } from "../services/encountersService";

// The catalogue's international name is printed; each viewer also sees
// the drug in their language when the catalogue has it
export function medicationName(
  names: { name: string; nameAz: string | null; nameRu: string | null },
  language: string,
): string {
  if (language.startsWith("az")) return names.nameAz ?? names.name;
  if (language.startsWith("ru")) return names.nameRu ?? names.name;
  return names.name;
}

export const itemName = (item: PrescriptionItem, language: string) =>
  medicationName(
    {
      name: item.medicationName,
      nameAz: item.medicationNameAz,
      nameRu: item.medicationNameRu,
    },
    language,
  );

export const catalogueName = (m: Medication, language: string) =>
  medicationName(m, language);

// Quick frequency texts, written in the doctor's language (the line keeps
// the text, so it prints the way it was written)
export const FREQUENCY_PRESETS = ["1", "2", "3", "4", "bedtime", "asNeeded"] as const;

export const frequencyText = (t: TFunction, preset: string) =>
  t(`encounters.prescriptions.frequency.${preset}`);

export function defaultFrequency(t: TFunction, timesPerDay: number | null): string {
  if (timesPerDay === null) return frequencyText(t, "asNeeded");
  return timesPerDay <= 4
    ? frequencyText(t, String(timesPerDay))
    : t("encounters.prescriptions.frequency.times", { count: timesPerDay });
}
