import type { ReactNode } from "react";
import styles from "./ChartKit.module.css";

export interface TooltipRow {
  color?: string;
  label: ReactNode;
  value: ReactNode;
}

// The one tooltip look of every chart: a title and value rows with tabular
// numbers. Recharts: <Tooltip content={({active, payload}) => …} />.
export function ChartTooltip({ title, rows }: { title?: ReactNode; rows: TooltipRow[] }) {
  return (
    <div className={styles.tooltip}>
      {title && <div className={styles.tooltipTitle}>{title}</div>}
      {rows.map((row, i) => (
        <div key={i} className={styles.tooltipRow}>
          {row.color && (
            <span
              className={styles.swatch}
              style={{ background: row.color }}
              aria-hidden
            />
          )}
          <span className={styles.tooltipLabel}>{row.label}</span>
          <span className={styles.tooltipValue}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}
