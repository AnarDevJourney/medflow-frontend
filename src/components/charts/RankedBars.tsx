import { Tooltip } from "antd";
import type { ReactNode } from "react";
import styles from "./ChartKit.module.css";

export interface RankedRow {
  key: string;
  label: ReactNode;
  value: number;
  // optional split of the bar (e.g. abnormal part of a lab test)
  segments?: { value: number; color: string; label: string }[];
  sub?: ReactNode; // after the value: "· 12 %"
  color?: string;
}

// A top-N list: name, value, and a bar scaled to the largest row. Numbers
// are printed, so the bar is only a visual aid.
export function RankedBars({
  rows,
  formatValue = (v) => v.toLocaleString(),
  ranked,
  max: maxRows,
}: {
  rows: RankedRow[];
  formatValue?: (v: number) => string;
  ranked?: boolean; // 1, 2, 3 … badges
  max?: number;
}) {
  const list = maxRows ? rows.slice(0, maxRows) : rows;
  const max = Math.max(...list.map((r) => r.value), 1);
  return (
    <ol className={styles.ranked}>
      {list.map((row, i) => (
        <li key={row.key} className={styles.rankedRow}>
          <span className={styles.rankedLabel}>
            {ranked && <span className={styles.rank}>{i + 1}</span>}
            <span>{row.label}</span>
          </span>
          <span className={styles.rankedValue}>
            {formatValue(row.value)}
            {row.sub && <span className={styles.rankedSub}> {row.sub}</span>}
          </span>
          <span className={styles.rankedTrack} aria-hidden>
            {row.segments ? (
              row.segments
                .filter((s) => s.value > 0)
                .map((s) => (
                  <Tooltip key={s.label} title={`${s.label}: ${formatValue(s.value)}`}>
                    <span
                      className={styles.rankedFill}
                      style={{
                        width: `${(s.value / max) * 100}%`,
                        background: s.color,
                        animationDelay: `${i * 50}ms`,
                      }}
                    />
                  </Tooltip>
                ))
            ) : (
              <span
                className={styles.rankedFill}
                style={{
                  width: `${(row.value / max) * 100}%`,
                  background: row.color ?? "var(--color-primary)",
                  animationDelay: `${i * 50}ms`,
                }}
              />
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
