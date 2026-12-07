import type { TFunction } from "i18next";
import { BODY_REGIONS, type BodyPlace, type FindingSeverity, type FindingType } from "./regions";

// "Sol diz" / "Left knee" / "Левое колено"; the trunk: "Döş qəfəsi (sol)"
export function placeName(t: TFunction, place: Omit<BodyPlace, "surface">): string {
  const region = t(`anatomy.regions.${place.region}`);
  if (place.side === "MIDLINE") return region;
  const side = t(`anatomy.sides.${place.side}`);
  if (!BODY_REGIONS[place.region].paired) {
    return t("anatomy.trunkSide", { region, side });
  }
  return t(`anatomy.sided.${place.region}.${place.side}`, {
    defaultValue: t("anatomy.pairedSide", { region, side }),
  });
}

// with the surface: "Sol diz · ön"
export function placeLabel(t: TFunction, place: BodyPlace): string {
  return `${placeName(t, place)} · ${t(`anatomy.surfaces.${place.surface}`)}`;
}

// "Ağrı · Orta · 6/10"
export function findingSummary(
  t: TFunction,
  f: { findingType: FindingType; severity: FindingSeverity; painScore: number | null },
): string {
  return [
    t(`anatomy.types.${f.findingType}`),
    t(`anatomy.severities.${f.severity}`),
    f.painScore !== null ? t("bodyMap.pain", { score: f.painScore }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
