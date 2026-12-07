import type { ReactNode } from "react";
import styles from "./ChartKit.module.css";

// Half-circle meter for one share (0–100 %). `tone` colors the arc by what
// the number means; the label always says it in words.
export function GaugeChart({
  value,
  label,
  display,
  tone = "primary",
}: {
  value: number | null;
  label: ReactNode;
  display?: ReactNode;
  tone?: "primary" | "success" | "warning" | "error";
}) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  const r = 80;
  const len = Math.PI * r;
  const color = `var(--color-${tone})`;
  return (
    <div className={styles.gauge} role="img" aria-label={`${value ?? "—"}%`}>
      <svg viewBox="0 0 200 110" className={styles.gaugeSvg} aria-hidden>
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--color-hover)"
          strokeWidth={16}
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * len} ${len}`}
          style={{ transition: "stroke-dasharray 700ms var(--ease-out)" }}
        />
      </svg>
      <span className={styles.gaugeValue}>
        {display ?? (value === null ? "—" : `${value}%`)}
      </span>
      <span className={styles.gaugeLabel}>{label}</span>
    </div>
  );
}
