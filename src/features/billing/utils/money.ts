// "12.00" → "12,00 ₼" (az, ru) / "12.00 ₼" (en): two decimals, thousands
// grouped, the manat sign after the number. Built by hand — browsers'
// ICU data often lacks the Azerbaijani currency format ("AZN 12.00").
export function formatMoney(value: string | number, language: string) {
  const amount = typeof value === "number" ? value : Number(value);
  const comma = language.startsWith("az") || language.startsWith("ru");
  const [whole, cents] = Math.abs(amount).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, comma ? "\u00a0" : ",");
  return `${amount < 0 ? "−" : ""}${grouped}${comma ? "," : "."}${cents}\u00a0₼`;
}

// Decimal separator of number inputs in the viewer's language
export const decimalSeparator = (language: string) =>
  language.startsWith("az") || language.startsWith("ru") ? "," : ".";

type Names = { name: string; nameAz: string | null; nameRu: string | null };

// The service in the viewer's language (the English name otherwise)
export function serviceName(s: Names, language: string): string {
  if (language.startsWith("az")) return s.nameAz ?? s.name;
  if (language.startsWith("ru")) return s.nameRu ?? s.name;
  return s.name;
}
