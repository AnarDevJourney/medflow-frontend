import type { BodyPlace, BodyPoint, BodyRegion, BodySide } from "./regions";

// The body model, built from simple shapes (no downloaded mesh): the same
// list draws the 3D mannequin and the 2D diagram, and tells which region a
// point belongs to. Units: the body is ~1.85 tall, feet at y ≈ -0.87, the
// patient faces +z, so the patient's LEFT is +x. Joint heights follow the
// BodyParts3D skeleton (scaled), so the organ models sit where they belong.

export type PartShape = "capsule" | "sphere";

export interface BodyPart {
  id: string;
  // the region a hit means before the front / back rules (resolvePlace)
  region: BodyRegion;
  // paired parts know their side; the rest take it from x
  side: BodySide | null;
  shape: PartShape;
  position: [number, number, number];
  radius: number;
  // capsules: length of the straight part (along local y)
  length: number;
  scale: [number, number, number];
  // radians about z (arms), or x (feet: the capsule lies along z)
  rotationZ: number;
  rotationX: number;
}

const ARM_ANGLE = 0.17; // A-pose: arms slightly away from the body
const SHOULDER_Y = 0.63;
const SHOULDER_X = 0.19;
const LEG_X = 0.088;

function part(
  id: string,
  region: BodyRegion,
  side: BodySide | null,
  shape: PartShape,
  position: [number, number, number],
  radius: number,
  extra: Partial<Pick<BodyPart, "length" | "scale" | "rotationZ" | "rotationX">> = {},
): BodyPart {
  return {
    id,
    region,
    side,
    shape,
    position,
    radius,
    length: extra.length ?? 0,
    scale: extra.scale ?? [1, 1, 1],
    rotationZ: extra.rotationZ ?? 0,
    rotationX: extra.rotationX ?? 0,
  };
}

// A point `t` down the arm from the shoulder joint
function armAt(sign: 1 | -1, t: number): [number, number, number] {
  return [
    sign * (SHOULDER_X + Math.sin(ARM_ANGLE) * t),
    SHOULDER_Y - Math.cos(ARM_ANGLE) * t,
    0,
  ];
}

function arm(sign: 1 | -1): BodyPart[] {
  const side: BodySide = sign === 1 ? "LEFT" : "RIGHT";
  const s = sign === 1 ? "l" : "r";
  const rotationZ = sign * ARM_ANGLE;
  return [
    part(`shoulder-${s}`, "SHOULDER", side, "sphere", [sign * SHOULDER_X, SHOULDER_Y, 0], 0.064),
    part(`upper-arm-${s}`, "UPPER_ARM", side, "capsule", armAt(sign, 0.165), 0.044, {
      length: 0.16,
      rotationZ,
    }),
    part(`elbow-${s}`, "ELBOW", side, "sphere", armAt(sign, 0.315), 0.042),
    part(`forearm-${s}`, "FOREARM", side, "capsule", armAt(sign, 0.435), 0.037, {
      length: 0.15,
      rotationZ,
    }),
    part(`wrist-${s}`, "WRIST", side, "sphere", armAt(sign, 0.555), 0.032),
    part(`hand-${s}`, "HAND", side, "capsule", armAt(sign, 0.625), 0.036, {
      length: 0.05,
      scale: [1.1, 1, 0.5],
      rotationZ,
    }),
  ];
}

function leg(sign: 1 | -1): BodyPart[] {
  const side: BodySide = sign === 1 ? "LEFT" : "RIGHT";
  const s = sign === 1 ? "l" : "r";
  const x = sign * LEG_X;
  return [
    part(`hip-${s}`, "HIP", side, "sphere", [sign * 0.112, 0.07, 0], 0.064),
    part(`thigh-${s}`, "THIGH", side, "capsule", [x, -0.15, 0], 0.068, { length: 0.25 }),
    part(`knee-${s}`, "KNEE", side, "sphere", [x, -0.375, 0.004], 0.056),
    part(`lower-leg-${s}`, "LOWER_LEG", side, "capsule", [x, -0.575, 0], 0.05, { length: 0.25 }),
    part(`ankle-${s}`, "ANKLE", side, "sphere", [x, -0.785, 0], 0.037),
    part(`foot-${s}`, "FOOT", side, "capsule", [x, -0.845, 0.045], 0.038, {
      length: 0.09,
      scale: [1.15, 1, 0.7],
      rotationX: Math.PI / 2,
    }),
  ];
}

// Drawing order = 2D stacking order (later on top)
export const BODY_PARTS: BodyPart[] = [
  part("pelvis", "PELVIS", null, "sphere", [0, 0.12, 0], 0.13, { scale: [1.15, 0.7, 0.8] }),
  part("abdomen", "ABDOMEN", null, "capsule", [0, 0.3, 0], 0.12, {
    length: 0.06,
    scale: [1.12, 1, 0.72],
  }),
  part("chest", "CHEST", null, "capsule", [0, 0.54, 0], 0.14, {
    length: 0.06,
    scale: [1.25, 1, 0.78],
  }),
  part("neck", "NECK", null, "capsule", [0, 0.7, 0], 0.048, { length: 0.05 }),
  part("head", "HEAD", null, "sphere", [0, 0.86, 0.005], 0.105, { scale: [0.9, 1.12, 1] }),
  ...leg(1),
  ...leg(-1),
  ...arm(1),
  ...arm(-1),
];

export const BODY_PART_BY_ID = new Map(BODY_PARTS.map((p) => [p.id, p]));

// The body's middle, where the camera looks
export const BODY_CENTER: [number, number, number] = [0, 0.05, 0];

const depthOf = (p: BodyPart) => p.radius * p.scale[2];
const widthOf = (p: BodyPart) => p.radius * p.scale[0];
const MIDLINE_BAND = 0.03;

const sideFromX = (x: number): BodySide =>
  x > MIDLINE_BAND ? "LEFT" : x < -MIDLINE_BAND ? "RIGHT" : "MIDLINE";

// Which region / side / surface a point on a part means
export function resolvePlace(p: BodyPart, point: BodyPoint): BodyPlace {
  const surface = point.z >= p.position[2] ? "ANTERIOR" : "POSTERIOR";
  const side = p.side ?? sideFromX(point.x);
  switch (p.id) {
    case "head": {
      const top = point.y > p.position[1] + p.radius * p.scale[1] * 0.55;
      return {
        region: surface === "ANTERIOR" && !top ? "FACE" : "HEAD",
        side: "MIDLINE",
        surface,
      };
    }
    case "neck":
      return { region: "NECK", side: "MIDLINE", surface };
    case "chest":
      return { region: surface === "ANTERIOR" ? "CHEST" : "UPPER_BACK", side, surface };
    case "abdomen":
      return { region: surface === "ANTERIOR" ? "ABDOMEN" : "LOWER_BACK", side, surface };
    case "pelvis": {
      const lr: BodySide = point.x >= 0 ? "LEFT" : "RIGHT";
      if (surface === "POSTERIOR") return { region: "BUTTOCK", side: lr, surface };
      return Math.abs(point.x) > 0.07
        ? { region: "GROIN", side: lr, surface }
        : { region: "PELVIS", side, surface };
    }
    default:
      return { region: p.region, side, surface };
  }
}

// The part a place sits on (marks without a point, region highlight)
const TRUNK_PART: Partial<Record<BodyRegion, string>> = {
  FACE: "head",
  HEAD: "head",
  NECK: "neck",
  CHEST: "chest",
  UPPER_BACK: "chest",
  ABDOMEN: "abdomen",
  LOWER_BACK: "abdomen",
  PELVIS: "pelvis",
  GROIN: "pelvis",
  BUTTOCK: "pelvis",
};

export function partIdFor(place: BodyPlace): string {
  const trunk = TRUNK_PART[place.region];
  if (trunk) return trunk;
  const suffix = place.side === "RIGHT" ? "r" : "l";
  return `${place.region.toLowerCase().replace("_", "-")}-${suffix}`;
}

// Where a mark without a 3D point is drawn: the middle of its region, on
// the front or the back
export function anchorFor(place: BodyPlace): BodyPoint {
  const { region, side, surface } = place;
  const p = BODY_PART_BY_ID.get(partIdFor(place)) ?? BODY_PART_BY_ID.get("chest")!;
  const front = surface === "ANTERIOR" ? 1 : -1;
  let x = p.position[0];
  let y = p.position[1];
  if (!p.side && side !== "MIDLINE") x += (side === "LEFT" ? 1 : -1) * widthOf(p) * 0.5;
  if (region === "GROIN") {
    x = (side === "LEFT" ? 1 : -1) * 0.09;
    y -= 0.03;
  }
  if (region === "BUTTOCK") x = (side === "LEFT" ? 1 : -1) * 0.07;
  if (region === "HEAD") y += p.radius * 0.6;
  const z = p.position[2] + front * depthOf(p) * (region === "HEAD" ? 0.55 : 0.98);
  return { x, y, z };
}
