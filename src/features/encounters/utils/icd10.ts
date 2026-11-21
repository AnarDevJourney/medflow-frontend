import type { Diagnosis, Icd10Code } from "../services/encountersService";

// The catalogue keeps the official (English) title; admins add Azerbaijani
// and Russian names. Each viewer sees their language when there is one.
export function icdName(
  names: { titleEn: string; titleAz: string | null; titleRu: string | null },
  language: string,
): string {
  if (language.startsWith("az")) return names.titleAz ?? names.titleEn;
  if (language.startsWith("ru")) return names.titleRu ?? names.titleEn;
  return names.titleEn;
}

export const codeName = (code: Icd10Code, language: string) => icdName(code, language);

// How a diagnosis reads: the doctor's own wording when they changed it,
// otherwise the code's name in the viewer's language
export function diagnosisText(d: Diagnosis, language: string) {
  if (!d.icd10Code || !d.icd10TitleEn) {
    return { main: d.description, official: null, custom: true };
  }
  const names = {
    titleEn: d.icd10TitleEn,
    titleAz: d.icd10TitleAz,
    titleRu: d.icd10TitleRu,
  };
  const localized = icdName(names, language);
  const custom = ![d.icd10TitleEn, d.icd10TitleAz, d.icd10TitleRu].includes(
    d.description,
  );
  return {
    main: custom ? d.description : localized,
    official: custom ? localized : null,
    custom,
  };
}
