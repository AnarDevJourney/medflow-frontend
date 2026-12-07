import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { useId } from "react";

// A tiny trend line under a KPI: no axes, no tooltip (the number above
// carries the value)
export function Sparkline({
  data,
  color = "var(--color-primary)",
  height = 36,
}: {
  data: number[];
  color?: string;
  height?: number;
}) {
  const id = useId().replace(/:/g, "");
  if (data.length < 2) return null;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart
        data={data.map((v, i) => ({ i, v }))}
        margin={{ top: 2, right: 0, bottom: 0, left: 0 }}
      >
        <defs>
          <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={[0, "dataMax"]} />
        <Area
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={2}
          fill={`url(#spark-${id})`}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
