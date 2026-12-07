// Body map vocabulary — mirrors medical-record-service body-regions.ts.
// Codes are stored; the UI only ever shows translated names.

export const BODY_REGIONS = {
  HEAD: { paired: false },
  FACE: { paired: false },
  NECK: { paired: false },
  CHEST: { paired: false },
  UPPER_BACK: { paired: false },
  ABDOMEN: { paired: false },
  LOWER_BACK: { paired: false },
  PELVIS: { paired: false },
  GROIN: { paired: true },
  BUTTOCK: { paired: true },
  SHOULDER: { paired: true },
  UPPER_ARM: { paired: true },
  ELBOW: { paired: true },
  FOREARM: { paired: true },
  WRIST: { paired: true },
  HAND: { paired: true },
  HIP: { paired: true },
  THIGH: { paired: true },
  KNEE: { paired: true },
  LOWER_LEG: { paired: true },
  ANKLE: { paired: true },
  FOOT: { paired: true },
} as const;

export type BodyRegion = keyof typeof BODY_REGIONS;
export const BODY_REGION_CODES = Object.keys(BODY_REGIONS) as BodyRegion[];

export type BodySide = "LEFT" | "RIGHT" | "MIDLINE";
export type BodySurface = "ANTERIOR" | "POSTERIOR";

export const FINDING_TYPES = [
  "PAIN",
  "WOUND",
  "FRACTURE",
  "RASH",
  "SWELLING",
  "BRUISE",
  "BURN",
  "NUMBNESS",
] as const;
export type FindingType = (typeof FINDING_TYPES)[number];

export const FINDING_SEVERITIES = ["MILD", "MODERATE", "SEVERE"] as const;
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

// The CSS variable that colors each type (both themes, global.css)
export const FINDING_COLOR_VAR: Record<FindingType, string> = {
  PAIN: "--body-pain",
  WOUND: "--body-wound",
  FRACTURE: "--body-fracture",
  RASH: "--body-rash",
  SWELLING: "--body-swelling",
  BRUISE: "--body-bruise",
  BURN: "--body-burn",
  NUMBNESS: "--body-numbness",
};

export const findingColor = (type: FindingType) => `var(${FINDING_COLOR_VAR[type]})`;

// Where a mark is: the place, not what it is
export interface BodyPlace {
  region: BodyRegion;
  side: BodySide;
  surface: BodySurface;
}

export interface BodyPoint {
  x: number;
  y: number;
  z: number;
}

// A side is required for paired parts; the trunk may be midline
export const sidesFor = (region: BodyRegion): BodySide[] =>
  BODY_REGIONS[region].paired ? ["LEFT", "RIGHT"] : ["MIDLINE", "LEFT", "RIGHT"];
