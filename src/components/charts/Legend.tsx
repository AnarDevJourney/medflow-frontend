import type { ReactNode } from "react";
import styles from "./ChartKit.module.css";

export interface LegendItem {
  key: string;
  label: ReactNode;
  color: string;
  value?: ReactNode;
  share?: number | null; // %
}

// Identity is never color alone: every swatch has its name and, when
// given, the value and share beside it
export function Legend({ items, inline }: { items: LegendItem[]; inline?: boolean }) {
  return (
    <ul
      className={[styles.legend, inline && styles.legendInline].filter(Boolean).join(" ")}
    >
      {items.map((item) => (
        <li key={item.key} className={styles.legendRow}>
          <span
            className={styles.swatch}
            style={{ background: item.color }}
            aria-hidden
          />
          <span className={styles.legendLabel}>{item.label}</span>
          {item.value !== undefined && (
            <span className={styles.legendValue}>{item.value}</span>
          )}
          {item.share !== undefined && (
            <span className={styles.legendShare}>
              {item.share === null ? "—" : `${item.share}%`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
