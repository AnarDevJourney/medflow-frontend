import dayjs from "@lib/dayjs";

export interface Bucket<V> {
  key: string;
  label: string; // axis: "7 Dec" / "Dec"
  title: string; // tooltip: "Mon, 7 December 2026" / "1–7 Dec" / "December 2026"
  value: V;
}

// Daily rows → at most `max` points: days, else 7-day steps, else months.
// `combine` merges the rows of one bucket (default: sum of `pick`).
export function bucketDaily<T, V = number>(
  rows: T[],
  dateOf: (row: T) => string,
  pick: (row: T) => V,
  max: number,
  combine?: (rows: T[]) => V,
): Bucket<V>[] {
  const merge =
    combine ??
    ((items: T[]) => items.reduce((s, r) => s + (pick(r) as number), 0) as unknown as V);
  if (rows.length <= max) {
    return rows.map((r) => {
      const d = dayjs(dateOf(r));
      return {
        key: dateOf(r),
        label: d.format("D MMM"),
        title: d.format("dd, D MMMM YYYY"),
        value: combine ? combine([r]) : pick(r),
      };
    });
  }
  if (Math.ceil(rows.length / 7) <= max) {
    const out: Bucket<V>[] = [];
    for (let i = 0; i < rows.length; i += 7) {
      const chunk = rows.slice(i, i + 7);
      const a = dayjs(dateOf(chunk[0]));
      const b = dayjs(dateOf(chunk[chunk.length - 1]));
      out.push({
        key: dateOf(chunk[0]),
        label: a.format("D MMM"),
        title: `${a.format("D MMM")} – ${b.format("D MMM YYYY")}`,
        value: merge(chunk),
      });
    }
    return out;
  }
  const months = new Map<string, T[]>();
  for (const r of rows) {
    const m = dateOf(r).slice(0, 7);
    months.set(m, [...(months.get(m) ?? []), r]);
  }
  return [...months].map(([m, items]) => ({
    key: m,
    label: dayjs(`${m}-01`).format("MMM"),
    title: dayjs(`${m}-01`).format("MMMM YYYY"),
    value: merge(items),
  }));
}

// ISO weekday 1 (Mon) … 7 (Sun) → name in the UI language
export const weekdayName = (iso: number, format = "dd") =>
  dayjs()
    .day(iso % 7)
    .format(format);
