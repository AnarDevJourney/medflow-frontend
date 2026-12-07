// Categorical chart colors in their fixed order (global.css --viz-1…8,
// validated for both themes). A series keeps its slot: color follows the
// entity, never its rank. More than 8 → fold into "Other".
export const VIZ = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--viz-${n})`);
export const viz = (index: number) => VIZ[index % VIZ.length];

// One-hue sequential step (0…1) from the card surface to the accent
export const seq = (t: number) =>
  t <= 0
    ? "var(--color-hover)"
    : `color-mix(in oklab, var(--color-primary) ${Math.round(12 + t * 88)}%, var(--color-card))`;

export const SEQ_STEPS = [0, 0.25, 0.5, 0.75, 1];

// Shared Recharts look: recessive axes and grid
export const AXIS = {
  tick: { fill: "var(--color-muted)", fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;
export const GRID = {
  stroke: "var(--color-border)",
  strokeDasharray: "0",
  vertical: false,
} as const;

// % change from `before` to `now`; null when there is no base
export const changePercent = (now: number, before: number): number | null =>
  before ? ((now - before) / before) * 100 : null;

// share in % with one decimal (0 when the whole is 0)
export const shareOf = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 1000) / 10 : 0;
