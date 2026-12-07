// The organ model (3D phase): which organ a diagnosis is about, so the
// doctor can show it to the patient. ICD-10 code ranges first, the chapter
// as a fallback; no match → no "show" button. Models: BodyParts3D
// (CC BY 4.0), public/models/organs/<model>.glb, already in body space.

export type OrganId =
  | "brain"
  | "heart"
  | "lungs"
  | "liver"
  | "stomach"
  | "kidneys"
  | "intestines"
  | "spine"
  | "knees"
  | "thyroid";

export interface Organ {
  id: OrganId;
  // GLB under /models/organs; null = no model, only the region is shown
  model: string | null;
  // mannequin parts to tint (also the 2D fallback)
  parts: string[];
  // where the camera looks when there is no model (thyroid)
  focus: [number, number, number];
}

export const ORGANS: Record<OrganId, Organ> = {
  brain: { id: "brain", model: "brain", parts: ["head"], focus: [0, 0.88, 0] },
  heart: { id: "heart", model: "heart", parts: ["chest"], focus: [0.01, 0.52, 0.04] },
  lungs: { id: "lungs", model: "lungs", parts: ["chest"], focus: [0, 0.52, 0] },
  liver: { id: "liver", model: "liver", parts: ["abdomen"], focus: [-0.04, 0.39, 0.02] },
  stomach: { id: "stomach", model: "stomach", parts: ["abdomen"], focus: [0.03, 0.38, 0.04] },
  kidneys: { id: "kidneys", model: "kidneys", parts: ["abdomen"], focus: [0, 0.29, -0.03] },
  intestines: { id: "intestines", model: "intestines", parts: ["abdomen", "pelvis"], focus: [0, 0.2, 0.04] },
  spine: { id: "spine", model: "spine", parts: ["neck", "chest", "abdomen"], focus: [0, 0.4, -0.04] },
  knees: { id: "knees", model: "knees", parts: ["knee-l", "knee-r"], focus: [0, -0.37, 0.01] },
  thyroid: { id: "thyroid", model: null, parts: ["neck"], focus: [0, 0.7, 0.02] },
};

// [from, to, organ] — inclusive, compared on the 3-character category
const RANGES: [string, string, OrganId][] = [
  ["C15", "C16", "stomach"],
  ["C18", "C21", "intestines"],
  ["C22", "C22", "liver"],
  ["C33", "C34", "lungs"],
  ["C64", "C65", "kidneys"],
  ["C71", "C71", "brain"],
  ["C73", "C73", "thyroid"],
  ["E00", "E07", "thyroid"],
  ["F00", "F99", "brain"],
  ["G00", "G47", "brain"],
  ["I00", "I52", "heart"],
  ["I60", "I69", "brain"],
  ["J00", "J99", "lungs"],
  ["K20", "K31", "stomach"],
  ["K35", "K38", "intestines"],
  ["K50", "K64", "intestines"],
  ["K70", "K77", "liver"],
  ["K80", "K83", "liver"],
  ["K90", "K93", "intestines"],
  ["M17", "M17", "knees"],
  ["M22", "M23", "knees"],
  ["M40", "M54", "spine"],
  ["N00", "N29", "kidneys"],
  ["S06", "S06", "brain"],
  ["S80", "S83", "knees"],
];

// ICD-10 chapter → organ when no range matched
const CHAPTERS: Partial<Record<number, OrganId>> = {
  5: "brain",
  6: "brain",
  9: "heart",
  10: "lungs",
  11: "stomach",
  14: "kidneys",
};

export function organFor(code: string | null, chapterNo: number | null): Organ | null {
  if (code) {
    const cat = code.slice(0, 3).toUpperCase();
    const hit = RANGES.find(([from, to]) => cat >= from && cat <= to);
    if (hit) return ORGANS[hit[2]];
  }
  const byChapter = chapterNo ? CHAPTERS[chapterNo] : undefined;
  return byChapter ? ORGANS[byChapter] : null;
}

export const ORGAN_ATTRIBUTION =
  "BodyParts3D, © The Database Center for Life Science, CC BY 4.0";
