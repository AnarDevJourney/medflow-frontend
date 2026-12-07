import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@components/charts/ChartTooltip";
import { DonutChart } from "@components/charts/DonutChart";
import { FunnelBars } from "@components/charts/FunnelBars";
import { Heatmap } from "@components/charts/Heatmap";
import { KpiTile } from "@components/charts/KpiTile";
import { Legend } from "@components/charts/Legend";
import { RankedBars } from "@components/charts/RankedBars";
import { AXIS, GRID, changePercent, viz } from "@components/charts/viz";
import kit from "@components/charts/ChartKit.module.css";
import { useAppointmentOverview } from "@features/appointments/hooks/useAppointments";
import { useTheme } from "@lib/theme/useTheme";
import { QueryState } from "../components/QueryState";
import styles from "../components/Dashboard.module.css";
import { useAppointmentInsights } from "../hooks/useDashboardData";
import { useFmt } from "../model/format";
import { bucketDaily, weekdayName } from "../model/series";
import type { WidgetProps } from "./types";

const STATUS = {
  COMPLETED: "var(--color-status-completed)",
  NO_SHOW: "var(--color-status-no-show)",
  CANCELLED: "var(--color-status-cancelled)",
  UPCOMING: "var(--color-status-scheduled)",
} as const;

export function AppointmentKpis({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const insights = useAppointmentInsights(range);
  const overview = useAppointmentOverview(range);
  const vs = t("dashboard.vsPrevious");
  return (
    <QueryState query={insights}>
      {({ current, previous, avgWaitMinutes, avgVisitMinutes }) => {
        const daily = overview.data?.daily ?? [];
        const spark = (pick: (d: (typeof daily)[number]) => number) =>
          bucketDaily(daily, (d) => d.date, pick, 20).map((b) => b.value);
        return (
          <div className={kit.kpis}>
            <KpiTile
              icon={<CalendarOutlined />}
              label={t("dashboard.kpi.visits")}
              value={f.n(current.total)}
              delta={{ percent: changePercent(current.total, previous.total), label: vs }}
              spark={spark(
                (d) =>
                  d.COMPLETED + d.NO_SHOW + d.SCHEDULED + d.CHECKED_IN + d.IN_PROGRESS,
              )}
            />
            <KpiTile
              icon={<CheckCircleOutlined />}
              label={t("dashboard.kpi.completed")}
              value={f.n(current.completed)}
              delta={{
                percent: changePercent(current.completed, previous.completed),
                label: vs,
              }}
              spark={spark((d) => d.COMPLETED)}
            />
            <KpiTile
              icon={<StopOutlined />}
              label={t("dashboard.kpi.noShowRate")}
              value={f.pct(current.noShowRate)}
              delta={{
                percent:
                  current.noShowRate !== null && previous.noShowRate
                    ? changePercent(current.noShowRate, previous.noShowRate)
                    : null,
                upIsGood: false,
                label: vs,
              }}
              hint={t("dashboard.kpi.noShowCount", { count: current.noShow })}
            />
            <KpiTile
              icon={<CloseCircleOutlined />}
              label={t("dashboard.kpi.cancelRate")}
              value={f.pct(current.cancelRate)}
              hint={t("dashboard.kpi.cancelCount", { count: current.cancelled })}
            />
            <KpiTile
              icon={<ClockCircleOutlined />}
              label={t("dashboard.kpi.avgWait")}
              value={f.minutes(avgWaitMinutes)}
              hint={t("dashboard.kpi.avgVisit", { value: f.minutes(avgVisitMinutes) })}
            />
          </div>
        );
      }}
    </QueryState>
  );
}

// Stacked areas per status over the period (weeks when the period is long)
export function AppointmentTrend({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const overview = useAppointmentOverview(range);
  const series = [
    {
      key: "COMPLETED",
      label: t("appointmentStatus.COMPLETED"),
      color: STATUS.COMPLETED,
    },
    { key: "UPCOMING", label: t("dashboard.status.upcoming"), color: STATUS.UPCOMING },
    { key: "NO_SHOW", label: t("appointmentStatus.NO_SHOW"), color: STATUS.NO_SHOW },
    {
      key: "CANCELLED",
      label: t("appointmentStatus.CANCELLED"),
      color: STATUS.CANCELLED,
    },
  ] as const;
  return (
    <QueryState query={overview} isEmpty={(d) => d.total === 0}>
      {(data) => {
        const mapped = data.daily.map((d) => ({
          date: d.date,
          COMPLETED: d.COMPLETED,
          UPCOMING: d.SCHEDULED + d.CHECKED_IN + d.IN_PROGRESS,
          NO_SHOW: d.NO_SHOW,
          CANCELLED: d.CANCELLED,
        }));
        type Row = Omit<(typeof mapped)[number], "date">;
        const buckets = bucketDaily<(typeof mapped)[number], Row>(
          mapped,
          (d) => d.date,
          (d) => d,
          45,
          (items) => ({
            COMPLETED: items.reduce((s, d) => s + d.COMPLETED, 0),
            UPCOMING: items.reduce((s, d) => s + d.UPCOMING, 0),
            NO_SHOW: items.reduce((s, d) => s + d.NO_SHOW, 0),
            CANCELLED: items.reduce((s, d) => s + d.CANCELLED, 0),
          }),
        );
        const rows = buckets.map((b) => ({ label: b.label, title: b.title, ...b.value }));
        return (
          <div className={styles.stackCol}>
            <Legend
              inline
              items={series.map((s) => ({
                key: s.key,
                label: s.label,
                color: s.color,
                value: f.n(rows.reduce((sum, r) => sum + r[s.key], 0)),
              }))}
            />
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as
                      (typeof rows)[number] | undefined;
                    if (!active || !row) return null;
                    return (
                      <ChartTooltip
                        title={row.title}
                        rows={series.map((s) => ({
                          color: s.color,
                          label: s.label,
                          value: f.n(row[s.key]),
                        }))}
                      />
                    );
                  }}
                />
                {series.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stackId="1"
                    stroke={s.color}
                    strokeWidth={2}
                    fill={s.color}
                    fillOpacity={0.18}
                    isAnimationActive={!reducedMotion}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        );
      }}
    </QueryState>
  );
}

export function AppointmentStatus({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const overview = useAppointmentOverview(range);
  const insights = useAppointmentInsights(range);
  return (
    <QueryState query={overview} isEmpty={(d) => d.total === 0}>
      {({ byStatus, total }) => (
        <div className={styles.stackCol}>
          <DonutChart
            centerLabel={t("dashboard.kpi.visits")}
            centerValue={f.n(total)}
            data={[
              {
                key: "c",
                label: t("appointmentStatus.COMPLETED"),
                value: byStatus.COMPLETED,
                color: STATUS.COMPLETED,
              },
              {
                key: "u",
                label: t("dashboard.status.upcoming"),
                value: byStatus.SCHEDULED + byStatus.CHECKED_IN + byStatus.IN_PROGRESS,
                color: STATUS.UPCOMING,
              },
              {
                key: "n",
                label: t("appointmentStatus.NO_SHOW"),
                value: byStatus.NO_SHOW,
                color: STATUS.NO_SHOW,
              },
              {
                key: "x",
                label: t("appointmentStatus.CANCELLED"),
                value: byStatus.CANCELLED,
                color: STATUS.CANCELLED,
              },
            ]}
          />
          {insights.data && insights.data.current.cancelled > 0 && (
            <p className={styles.note}>
              {t("dashboard.lateCancellations", {
                late: insights.data.cancellations.late,
                total: insights.data.current.cancelled,
              })}
            </p>
          )}
        </div>
      )}
    </QueryState>
  );
}

export function AppointmentHeatmap({ range }: WidgetProps) {
  const { t } = useTranslation();
  const insights = useAppointmentInsights(range);
  return (
    <QueryState query={insights} isEmpty={(d) => d.heatmap.length === 0}>
      {({ heatmap }) => {
        const cell = new Map(heatmap.map((h) => [`${h.weekday}-${h.hour}`, h.count]));
        const hours = heatmap.map((h) => h.hour);
        const from = Math.min(8, ...hours);
        const to = Math.max(18, ...hours);
        return (
          <Heatmap
            rows={[1, 2, 3, 4, 5, 6, 7].map((d) => ({ key: d, label: weekdayName(d) }))}
            columns={Array.from({ length: to - from + 1 }, (_, i) => ({
              key: from + i,
              label: String(from + i).padStart(2, "0"),
            }))}
            value={(r, c) => cell.get(`${r}-${c}`) ?? 0}
            cellLabel={(r, c, v) =>
              t("dashboard.heatCell", {
                day: weekdayName(Number(r), "dddd"),
                hour: `${String(c).padStart(2, "0")}:00`,
                count: v,
              })
            }
            lessLabel={t("dashboard.less")}
            moreLabel={t("dashboard.more")}
          />
        );
      }}
    </QueryState>
  );
}

export function AppointmentFunnel({ range }: WidgetProps) {
  const { t } = useTranslation();
  const insights = useAppointmentInsights(range);
  return (
    <QueryState query={insights} isEmpty={(d) => d.funnel.booked === 0}>
      {({ funnel }) => (
        <FunnelBars
          steps={[
            { key: "b", label: t("dashboard.funnel.booked"), value: funnel.booked },
            { key: "c", label: t("dashboard.funnel.checkedIn"), value: funnel.checkedIn },
            { key: "s", label: t("dashboard.funnel.started"), value: funnel.started },
            { key: "d", label: t("dashboard.funnel.completed"), value: funnel.completed },
          ]}
          dropLabel={(p) => t("dashboard.funnel.kept", { value: p })}
        />
      )}
    </QueryState>
  );
}

export function AppointmentLeadTime({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const insights = useAppointmentInsights(range);
  return (
    <QueryState query={insights} isEmpty={(d) => d.leadTime.every((b) => b.count === 0)}>
      {({ leadTime }) => {
        const rows = leadTime.map((b) => ({
          ...b,
          label: t(`dashboard.leadTime.${b.bucket}`),
        }));
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} interval={0} fontSize={11} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !row) return null;
                  return (
                    <ChartTooltip
                      title={row.label}
                      rows={[{ label: t("dashboard.kpi.visits"), value: f.n(row.count) }]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="count"
                fill="var(--color-primary)"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
                isAnimationActive={!reducedMotion}
                label={{ position: "top", fill: "var(--color-muted)", fontSize: 11 }}
              />
            </BarChart>
          </ResponsiveContainer>
        );
      }}
    </QueryState>
  );
}

// Departments as the spokes of a radar (a list below 3 departments)
export function AppointmentDepartments({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const overview = useAppointmentOverview(range);
  return (
    <QueryState query={overview} isEmpty={(d) => d.departments.length === 0}>
      {({ departments }) =>
        departments.length < 3 ? (
          <RankedBars
            rows={departments.map((d) => ({
              key: d.departmentId,
              label: d.name,
              value: d.count,
            }))}
          />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={departments} outerRadius="72%">
              <PolarGrid stroke="var(--color-border)" />
              <PolarAngleAxis
                dataKey="code"
                tick={{ fill: "var(--color-muted)", fontSize: 12 }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  const d = payload?.[0]?.payload as
                    (typeof departments)[number] | undefined;
                  if (!active || !d) return null;
                  return (
                    <ChartTooltip
                      title={d.name}
                      rows={[{ label: t("dashboard.kpi.visits"), value: f.n(d.count) }]}
                    />
                  );
                }}
              />
              <Radar
                dataKey="count"
                stroke="var(--color-primary)"
                strokeWidth={2}
                fill="var(--color-primary)"
                fillOpacity={0.2}
                dot={{ r: 3, fill: "var(--color-primary)" }}
                isAnimationActive={!reducedMotion}
              />
            </RadarChart>
          </ResponsiveContainer>
        )
      }
    </QueryState>
  );
}

export function AppointmentDoctors({ range }: WidgetProps) {
  const overview = useAppointmentOverview(range);
  return (
    <QueryState query={overview} isEmpty={(d) => d.doctors.length === 0}>
      {({ doctors }) => (
        <RankedBars
          ranked
          rows={doctors.map((d) => ({ key: d.doctorId, label: d.name, value: d.count }))}
        />
      )}
    </QueryState>
  );
}

export function AppointmentTypes({ range }: WidgetProps) {
  const { t } = useTranslation();
  const insights = useAppointmentInsights(range);
  return (
    <QueryState
      query={insights}
      isEmpty={(d) =>
        d.byType.CONSULTATION + d.byType.FOLLOW_UP + d.byType.CHECK_UP === 0
      }
    >
      {({ byType }) => (
        <DonutChart
          half
          height={150}
          centerLabel={t("dashboard.kpi.visits")}
          data={(["CONSULTATION", "FOLLOW_UP", "CHECK_UP"] as const).map((k, i) => ({
            key: k,
            label: t(`appointments.types.${k}`),
            value: byType[k],
            color: viz(i),
          }))}
        />
      )}
    </QueryState>
  );
}
