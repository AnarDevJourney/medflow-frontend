import { Tooltip } from "antd";
import type { ReactNode } from "react";
import { SEQ_STEPS, seq } from "./viz";
import styles from "./ChartKit.module.css";

// Rows × columns of counts in one hue (light = few, dark = many). Every
// cell has a tooltip with its exact number; a scale explains the steps.
export function Heatmap({
  rows,
  columns,
  value,
  cellLabel,
  lessLabel,
  moreLabel,
}: {
  rows: { key: number | string; label: ReactNode }[];
  columns: { key: number | string; label: ReactNode }[];
  value: (row: number | string, col: number | string) => number;
  cellLabel: (row: number | string, col: number | string, v: number) => string;
  lessLabel: string;
  moreLabel: string;
}) {
  let max = 0;
  for (const r of rows) for (const c of columns) max = Math.max(max, value(r.key, c.key));
  return (
    <div>
      <div
        className={styles.heatmap}
        style={{
          gridTemplateColumns: `max-content repeat(${columns.length}, minmax(14px, 1fr))`,
        }}
        role="table"
      >
        <span />
        {columns.map((c, i) => (
          <span key={c.key} className={`${styles.heatLabel} ${styles.heatColLabel}`}>
            {/* every second hour label on narrow widgets */}
            {columns.length > 10 && i % 2 ? "" : c.label}
          </span>
        ))}
        {rows.map((r) => (
          <div key={r.key} style={{ display: "contents" }} role="row">
            <span className={styles.heatLabel}>{r.label}</span>
            {columns.map((c) => {
              const v = value(r.key, c.key);
              const text = cellLabel(r.key, c.key, v);
              return (
                <Tooltip key={c.key} title={text} mouseEnterDelay={0}>
                  <span
                    className={styles.heatCell}
                    style={{ background: seq(max ? v / max : 0) }}
                    role="cell"
                    aria-label={text}
                    tabIndex={-1}
                  />
                </Tooltip>
              );
            })}
          </div>
        ))}
      </div>
      <div className={styles.scale} aria-hidden>
        {lessLabel}
        {SEQ_STEPS.map((s) => (
          <span key={s} className={styles.scaleStep} style={{ background: seq(s) }} />
        ))}
        {moreLabel}
      </div>
    </div>
  );
}
