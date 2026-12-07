import type { ReactNode } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useTheme } from "@lib/theme/useTheme";
import { ChartTooltip } from "./ChartTooltip";
import { Legend } from "./Legend";
import { shareOf } from "./viz";
import styles from "./DonutChart.module.css";

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  color: string;
}

// A donut with the total in the middle and a legend that prints every
// value and share (≤ 5 slices — fold the rest into "Other" before)
export function DonutChart({
  data,
  centerLabel,
  centerValue,
  formatValue = (v) => v.toLocaleString(),
  height = 180,
  half,
}: {
  data: DonutSlice[];
  centerLabel?: ReactNode;
  centerValue?: ReactNode;
  formatValue?: (value: number) => string;
  height?: number;
  half?: boolean; // semicircle
}) {
  const { reducedMotion } = useTheme();
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const shown = data.filter((d) => d.value > 0);
  return (
    <div className={styles.donut}>
      <div className={styles.chart} style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={shown}
              dataKey="value"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              startAngle={half ? 180 : 90}
              endAngle={half ? 0 : -270}
              cy={half ? "85%" : "50%"}
              paddingAngle={shown.length > 1 ? 1.5 : 0}
              cornerRadius={4}
              stroke="var(--color-card)"
              strokeWidth={2}
              isAnimationActive={!reducedMotion}
              animationDuration={700}
            >
              {shown.map((d) => (
                <Cell key={d.key} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as DonutSlice | undefined;
                if (!active || !d) return null;
                return (
                  <ChartTooltip
                    rows={[
                      {
                        color: d.color,
                        label: d.label,
                        value: `${formatValue(d.value)} · ${shareOf(d.value, total)}%`,
                      },
                    ]}
                  />
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {(centerValue !== undefined || centerLabel) && (
          <div
            className={[styles.center, half && styles.centerHalf]
              .filter(Boolean)
              .join(" ")}
          >
            <span className={styles.centerValue}>
              {centerValue ?? formatValue(total)}
            </span>
            {centerLabel && <span className={styles.centerLabel}>{centerLabel}</span>}
          </div>
        )}
      </div>
      <Legend
        items={data.map((d) => ({
          key: d.key,
          label: d.label,
          color: d.color,
          value: formatValue(d.value),
          share: total ? shareOf(d.value, total) : null,
        }))}
      />
    </div>
  );
}
