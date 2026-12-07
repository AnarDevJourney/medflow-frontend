import { Tooltip } from "antd";
import { Legend } from "./Legend";
import { shareOf } from "./viz";
import styles from "./ChartKit.module.css";

export interface StackPart {
  key: string;
  label: string;
  value: number;
  color: string;
}

// One 100 % bar split into parts, with the legend (values + shares) below
export function StackBar({
  parts,
  formatValue = (v) => v.toLocaleString(),
  legend = true,
}: {
  parts: StackPart[];
  formatValue?: (v: number) => string;
  legend?: boolean;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <div
        className={styles.stack}
        role="img"
        aria-label={parts.map((p) => `${p.label} ${formatValue(p.value)}`).join(", ")}
      >
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <Tooltip
              key={p.key}
              title={`${p.label}: ${formatValue(p.value)} · ${shareOf(p.value, total)}%`}
            >
              <span
                className={styles.stackPart}
                style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
              />
            </Tooltip>
          ))}
      </div>
      {legend && (
        <Legend
          items={parts.map((p) => ({
            key: p.key,
            label: p.label,
            color: p.color,
            value: formatValue(p.value),
            share: total ? shareOf(p.value, total) : null,
          }))}
        />
      )}
    </div>
  );
}
