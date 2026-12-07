import type { SavedWidget, WidgetSize } from "../services/dashboardService";
import type { PlacedWidget, WidgetDef } from "../widgets/types";

// Saved layout + the widgets this user may see → what the grid shows.
// No saved layout = the registry order with default sizes. Widgets the
// saved layout doesn't know yet (new in this version) are appended with
// their default visibility; ids that are unknown or not allowed are skipped.
export function resolveLayout(
  saved: SavedWidget[] | null,
  allowed: WidgetDef[],
): PlacedWidget[] {
  const fresh = (def: WidgetDef): PlacedWidget => ({
    def,
    size: def.defaultSize,
    hidden: Boolean(def.defaultHidden),
  });
  if (!saved) return allowed.map(fresh);
  const byId = new Map(allowed.map((d) => [d.id, d]));
  const placed: PlacedWidget[] = [];
  for (const s of saved) {
    const def = byId.get(s.id);
    if (!def) continue;
    byId.delete(s.id);
    placed.push({
      def,
      size: def.sizes.includes(s.size) ? s.size : def.defaultSize,
      hidden: s.hidden,
    });
  }
  for (const def of byId.values()) placed.push(fresh(def));
  return placed;
}

// Back to the stored shape. Saved entries this user can't see right now
// (a permission taken away for a while) are kept at the end.
export function toSaved(
  placed: PlacedWidget[],
  previous: SavedWidget[] | null,
): SavedWidget[] {
  const out = placed.map(({ def, size, hidden }) => ({ id: def.id, size, hidden }));
  const ids = new Set(out.map((w) => w.id));
  for (const s of previous ?? []) if (!ids.has(s.id)) out.push(s);
  return out;
}

const WIDE: Record<WidgetSize, number> = { s: 3, m: 4, l: 6, xl: 8, full: 12 };
// ≤1100px wide grid: two small cards per row, everything else full width
export const MEDIUM: Record<WidgetSize, number> = { s: 6, m: 6, l: 12, xl: 12, full: 12 };

// Columns per widget on a 12-column row. Widgets keep their order; when the
// next one doesn't fit, the leftover columns of the row are shared out to
// the row's widgets (last ones first), so no row ends with a hole.
export function packRows(
  sizes: WidgetSize[],
  cols: Record<WidgetSize, number> = WIDE,
): number[] {
  const spans = sizes.map((s) => cols[s]);
  let rowStart = 0;
  let used = 0;
  const close = (end: number) => {
    let free = 12 - used;
    for (let i = end - 1; free > 0 && i >= rowStart; i--) {
      spans[i] += 1;
      free -= 1;
      if (i === rowStart && free > 0) i = end; // another round
    }
  };
  spans.forEach((span, i) => {
    if (used + span > 12) {
      close(i);
      rowStart = i;
      used = 0;
    }
    used += span;
  });
  close(spans.length);
  return spans;
}
