import { Tooltip } from "antd";
import type { ReactNode } from "react";
import styles from "./ChartKit.module.css";

// Two-sided bars around a middle label column (population pyramid):
// left and right share one scale, oldest band on top
export function PyramidChart({
  rows,
  leftLabel,
  rightLabel,
  leftColor = "var(--viz-1)",
  rightColor = "var(--viz-2)",
}: {
  rows: { key: string; label: ReactNode; left: number; right: number }[];
  leftLabel: string;
  rightLabel: string;
  leftColor?: string;
  rightColor?: string;
}) {
  const max = Math.max(...rows.flatMap((r) => [r.left, r.right]), 1);
  return (
    <div className={styles.pyramid}>
      <div className={styles.pyramidHead}>
        <span>
          <span
            className={styles.swatch}
            style={{ background: leftColor, display: "inline-block", marginRight: 6 }}
          />
          {leftLabel}
        </span>
        <span />
        <span>
          <span
            className={styles.swatch}
            style={{ background: rightColor, display: "inline-block", marginRight: 6 }}
          />
          {rightLabel}
        </span>
      </div>
      {[...rows].reverse().map((r) => (
        <div key={r.key} className={styles.pyramidRow}>
          <Tooltip title={`${leftLabel} · ${r.label}: ${r.left}`}>
            <span className={`${styles.pyramidSide} ${styles.pyramidLeft}`}>
              <span
                className={styles.pyramidBar}
                style={{ width: `${(r.left / max) * 85}%`, background: leftColor }}
              />
              {r.left}
            </span>
          </Tooltip>
          <span className={styles.pyramidBand}>{r.label}</span>
          <Tooltip title={`${rightLabel} · ${r.label}: ${r.right}`}>
            <span className={styles.pyramidSide}>
              <span
                className={styles.pyramidBar}
                style={{ width: `${(r.right / max) * 85}%`, background: rightColor }}
              />
              {r.right}
            </span>
          </Tooltip>
        </div>
      ))}
    </div>
  );
}
