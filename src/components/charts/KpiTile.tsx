import { ArrowDownOutlined, ArrowUpOutlined, MinusOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { Sparkline } from "./Sparkline";
import styles from "./ChartKit.module.css";

export interface KpiDelta {
  // change vs the period before, in % (null = nothing to compare with)
  percent: number | null;
  // is "up" good (visits) or bad (no-shows)?
  upIsGood?: boolean;
  label?: string; // "vs previous 30 days"
}

// One headline number with its change and an optional trend
export function KpiTile({
  label,
  value,
  icon,
  delta,
  hint,
  spark,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  delta?: KpiDelta;
  hint?: ReactNode;
  spark?: number[];
}) {
  let deltaNode: ReactNode = null;
  if (delta && delta.percent !== null) {
    const flat = Math.abs(delta.percent) < 0.5;
    const up = delta.percent > 0;
    const good = flat ? null : up === (delta.upIsGood ?? true);
    deltaNode = (
      <span
        className={[
          styles.delta,
          good === null ? styles.deltaFlat : good ? styles.deltaGood : styles.deltaBad,
        ].join(" ")}
      >
        {flat ? <MinusOutlined /> : up ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
        {Math.abs(delta.percent) > 999 ? "999+" : Math.abs(Math.round(delta.percent))}%
      </span>
    );
  }
  return (
    <div className={styles.kpi}>
      <span className={styles.kpiTop}>
        {icon && (
          <span className={styles.kpiIcon} aria-hidden>
            {icon}
          </span>
        )}
        {label}
      </span>
      <span className={styles.kpiValue}>{value}</span>
      <span className={styles.kpiFoot}>
        {deltaNode}
        {deltaNode && delta?.label && <span>{delta.label}</span>}
        {hint && <span>{hint}</span>}
      </span>
      {spark && (
        <div className={styles.kpiSpark} aria-hidden>
          <Sparkline data={spark} />
        </div>
      )}
    </div>
  );
}
