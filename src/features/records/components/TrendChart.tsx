import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@lib/theme/useTheme";
import styles from "./Records.module.css";

export interface TrendSeries {
  key: string;
  label: string;
  // end-of-line label when there are two series ("Sys")
  short?: string;
  // a CSS color (var(--…))
  color: string;
}

export interface TrendPoint {
  // short axis label and the full one for the tooltip / table
  label: string;
  full: string;
  [series: string]: number | string | null;
}

// A small line chart of one measure over the visits: one y-axis, thin 2px
// lines with ≥8px markers, the normal range as a quiet band, crosshair +
// tooltip, a legend + end labels when there are two series, and the same
// numbers as a screen-reader table.
export function TrendChart({
  title,
  unit,
  series,
  data,
  band,
  decimals = 0,
  height = 180,
  extra,
}: {
  title: string;
  unit: string;
  series: TrendSeries[];
  data: TrendPoint[];
  // the normal range [low, high]
  band?: [number, number];
  decimals?: number;
  height?: number;
  // extra tooltip line per point (e.g. BMI next to weight)
  extra?: (point: TrendPoint) => string | null;
}) {
  const { reducedMotion } = useTheme();
  const fmt = (v: unknown) =>
    typeof v === "number"
      ? v.toLocaleString(undefined, { maximumFractionDigits: decimals })
      : "—";
  const last = data[data.length - 1];

  return (
    <figure className={styles.trend}>
      <figcaption className={styles.trendHead}>
        <span className={styles.trendTitle}>{title}</span>
        {last && (
          <span className={styles.trendLatest}>
            {series.map((s) => fmt(last[s.key])).join(" / ")}{" "}
            <span className={styles.trendUnit}>{unit}</span>
          </span>
        )}
      </figcaption>
      {series.length > 1 && (
        <ul className={styles.legend}>
          {series.map((s) => (
            <li key={s.key}>
              <span
                className={styles.swatch}
                style={{ background: s.color }}
                aria-hidden="true"
              />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div aria-hidden="true">
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            data={data}
            margin={{ top: 10, right: series.length > 1 ? 34 : 12, bottom: 0, left: -18 }}
          >
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            {band && (
              <ReferenceArea
                y1={band[0]}
                y2={band[1]}
                fill="var(--color-success)"
                fillOpacity={0.08}
                stroke="none"
                ifOverflow="extendDomain"
              />
            )}
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "var(--color-border)" }}
              tick={{ fill: "var(--color-muted)", fontSize: 12 }}
              minTickGap={16}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--color-muted)", fontSize: 12 }}
              width={48}
              domain={["auto", "auto"]}
              allowDecimals={decimals > 0}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-muted)", strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as TrendPoint;
                const more = extra?.(point);
                return (
                  <div className={styles.tooltip}>
                    <div className={styles.tooltipLabel}>{point.full}</div>
                    {series.map((s) => (
                      <div key={s.key} className={styles.tooltipRow}>
                        {series.length > 1 && (
                          <span
                            className={styles.swatch}
                            style={{ background: s.color }}
                          />
                        )}
                        {series.length > 1 && <span>{s.label}</span>}
                        <span className={styles.tooltipValue}>
                          {fmt(point[s.key])} {unit}
                        </span>
                      </div>
                    ))}
                    {more && <div className={styles.tooltipRow}>{more}</div>}
                  </div>
                );
              }}
            />
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2, stroke: "var(--color-card)", fill: s.color }}
                activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--color-card)" }}
                connectNulls
                isAnimationActive={!reducedMotion}
                label={
                  series.length > 1
                    ? ({
                        x,
                        y,
                        index,
                      }: {
                        x?: number | string;
                        y?: number | string;
                        index?: number;
                      }) =>
                        index === data.length - 1 ? (
                          <text
                            x={Number(x) + 8}
                            y={Number(y) + 4}
                            fontSize={11}
                            fill="var(--color-muted)"
                          >
                            {s.short ?? s.label}
                          </text>
                        ) : null
                    : undefined
                }
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">—</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label} ({unit})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.full}</th>
              {series.map((s) => (
                <td key={s.key}>{fmt(p[s.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
