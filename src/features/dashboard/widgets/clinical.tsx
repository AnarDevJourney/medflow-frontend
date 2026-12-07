import {
  ClockCircleOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  SolutionOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@components/charts/ChartTooltip";
import { DonutChart } from "@components/charts/DonutChart";
import { GaugeChart } from "@components/charts/GaugeChart";
import { KpiTile } from "@components/charts/KpiTile";
import { Legend } from "@components/charts/Legend";
import { RankedBars } from "@components/charts/RankedBars";
import { StackBar } from "@components/charts/StackBar";
import { AXIS, GRID, changePercent, shareOf, viz } from "@components/charts/viz";
import kit from "@components/charts/ChartKit.module.css";
import { icdName } from "@features/encounters/utils/icd10";
import { useLabStats, useTopDiagnoses } from "@features/records/hooks/useRecords";
import { useMyStaffProfile } from "@features/staff/hooks/useStaff";
import { useTheme } from "@lib/theme/useTheme";
import { Fact } from "../components/Fact";
import { QueryState } from "../components/QueryState";
import styles from "../components/Dashboard.module.css";
import { useClinicalInsights } from "../hooks/useDashboardData";
import { useFmt, useLocalName } from "../model/format";
import { bucketDaily } from "../model/series";
import type { WidgetProps } from "./types";

export function ClinicalKpis({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useClinicalInsights(range);
  return (
    <QueryState query={q}>
      {({ totals, daily }) => (
        <div className={kit.kpis}>
          <KpiTile
            icon={<SolutionOutlined />}
            label={t("dashboard.kpi.encounters")}
            value={f.n(totals.visits)}
            delta={{
              percent: changePercent(totals.visits, totals.visitsPrevious),
              label: t("dashboard.vsPrevious"),
            }}
            spark={bucketDaily(
              daily,
              (d) => d.date,
              (d) => d.visits,
              20,
            ).map((b) => b.value)}
          />
          <KpiTile
            icon={<ClockCircleOutlined />}
            label={t("dashboard.kpi.avgVisitLength")}
            value={f.minutes(totals.avgVisitMinutes)}
            hint={t("dashboard.kpi.patientsSeen", { count: totals.patients })}
          />
          <KpiTile
            icon={<FileTextOutlined />}
            label={t("dashboard.kpi.prescriptions")}
            value={f.n(totals.prescriptions)}
            hint={
              totals.allergyOverrides
                ? t("dashboard.kpi.overrides", { count: totals.allergyOverrides })
                : t("dashboard.kpi.noOverrides")
            }
          />
          <KpiTile
            icon={<ExperimentOutlined />}
            label={t("dashboard.kpi.labOrders")}
            value={f.n(totals.labOrders)}
            hint={t("dashboard.kpi.turnaround", {
              value: f.minutes(totals.avgTurnaroundMinutes),
            })}
          />
          <KpiTile
            icon={<WarningOutlined />}
            label={t("dashboard.kpi.abnormal")}
            value={f.pct(totals.abnormalRate)}
            hint={t("dashboard.kpi.followUp", { value: f.pct(totals.followUpRate) })}
          />
        </div>
      )}
    </QueryState>
  );
}

export function ClinicalVisits({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useClinicalInsights(range);
  const series = [
    { key: "visits", label: t("dashboard.series.started"), color: "var(--viz-1)" },
    { key: "closed", label: t("dashboard.series.closed"), color: "var(--viz-3)" },
  ] as const;
  return (
    <QueryState query={q} isEmpty={(d) => d.totals.visits === 0}>
      {({ daily }) => {
        type V = { visits: number; closed: number };
        const rows = bucketDaily<(typeof daily)[number], V>(
          daily,
          (d) => d.date,
          (d) => d,
          45,
          (items) => ({
            visits: items.reduce((s, d) => s + d.visits, 0),
            closed: items.reduce((s, d) => s + d.closed, 0),
          }),
        ).map((b) => ({ label: b.label, title: b.title, ...b.value }));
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
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                    if (!active || !r) return null;
                    return (
                      <ChartTooltip
                        title={r.title}
                        rows={series.map((s) => ({
                          color: s.color,
                          label: s.label,
                          value: f.n(r[s.key]),
                        }))}
                      />
                    );
                  }}
                />
                {series.map((s, i) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={2}
                    strokeDasharray={i ? "5 4" : undefined}
                    dot={false}
                    activeDot={{ r: 5, stroke: "var(--color-card)", strokeWidth: 2 }}
                    isAnimationActive={!reducedMotion}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        );
      }}
    </QueryState>
  );
}

interface TreeNode {
  name: string;
  size: number;
  color: string;
  share: number;
  [key: string]: unknown;
}

// Treemap cell: a tinted tile with a colored edge, the text in text ink
function TreeCell(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  color?: string;
  share?: number;
}) {
  const { x = 0, y = 0, width = 0, height = 0, name, color, share } = props;
  if (width <= 0 || height <= 0) return null;
  const roomy = width > 70 && height > 38;
  return (
    <g>
      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height={height - 2}
        rx={6}
        fill={`color-mix(in oklab, ${color} 26%, var(--color-card))`}
        stroke="var(--color-card)"
        strokeWidth={2}
      />
      <rect x={x + 1} y={y + 1} width={4} height={height - 2} rx={2} fill={color} />
      {roomy && (
        <>
          <text
            x={x + 12}
            y={y + 20}
            fill="var(--color-text)"
            fontSize={12}
            fontWeight={600}
          >
            {name && name.length * 7 > width - 16
              ? `${name.slice(0, Math.max(3, Math.floor((width - 24) / 7)))}…`
              : name}
          </text>
          <text x={x + 12} y={y + 36} fill="var(--color-muted)" fontSize={11}>
            {share}%
          </text>
        </>
      )}
    </g>
  );
}

export function ClinicalChapters({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useClinicalInsights(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.chapters.length === 0}>
      {({ chapters }) => {
        const total = chapters.reduce((s, c) => s + c.count, 0);
        const top = chapters.slice(0, 7);
        const rest = chapters.slice(7).reduce((s, c) => s + c.count, 0);
        const nodes: TreeNode[] = [
          ...top.map((c, i) => ({
            name: t(`dashboard.icdChapters.${c.chapterNo}`),
            size: c.count,
            color: viz(i),
            share: shareOf(c.count, total),
          })),
          ...(rest
            ? [
                {
                  name: t("dashboard.other"),
                  size: rest,
                  color: "var(--color-status-cancelled)",
                  share: shareOf(rest, total),
                },
              ]
            : []),
        ];
        return (
          <div className={styles.stackCol}>
            <ResponsiveContainer width="100%" height={230}>
              <Treemap
                data={nodes}
                dataKey="size"
                isAnimationActive={false}
                content={<TreeCell />}
              >
                <Tooltip
                  content={({ active, payload }) => {
                    const n = payload?.[0]?.payload as TreeNode | undefined;
                    if (!active || !n) return null;
                    return (
                      <ChartTooltip
                        rows={[
                          {
                            color: n.color,
                            label: n.name,
                            value: `${f.n(n.size)} · ${n.share}%`,
                          },
                        ]}
                      />
                    );
                  }}
                />
              </Treemap>
            </ResponsiveContainer>
            <Legend
              inline
              items={nodes.map((n) => ({
                key: n.name,
                label: n.name,
                color: n.color,
                value: f.n(n.size),
              }))}
            />
          </div>
        );
      }}
    </QueryState>
  );
}

export function ClinicalTopDiagnoses({ range }: WidgetProps) {
  const { i18n } = useTranslation();
  const q = useTopDiagnoses(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => d.items.length === 0}>
      {({ items }) => (
        <RankedBars
          ranked
          max={8}
          rows={items.map((d) => ({
            key: d.code,
            label: (
              <>
                <strong>{d.code}</strong> {icdName(d, i18n.language)}
              </>
            ),
            value: d.count,
          }))}
        />
      )}
    </QueryState>
  );
}

export function ClinicalMedications({ range }: WidgetProps) {
  const name = useLocalName();
  const q = useClinicalInsights(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.medications.length === 0}>
      {({ medications }) => (
        <RankedBars
          ranked
          rows={medications.map((m, i) => ({
            key: `${i}-${m.name}`,
            label: name(m),
            value: m.count,
            color: "var(--viz-3)",
          }))}
        />
      )}
    </QueryState>
  );
}

const BP_COLORS = {
  NORMAL: "var(--color-success)",
  ELEVATED: "var(--viz-4)",
  STAGE_1: "var(--viz-2)",
  STAGE_2: "var(--color-error)",
} as const;

export function ClinicalBloodPressure({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useClinicalInsights(range);
  return (
    <QueryState
      query={q}
      isEmpty={(d) => Object.values(d.bloodPressure).every((v) => v === 0)}
    >
      {({ bloodPressure }) => (
        <div className={styles.stackCol}>
          <DonutChart
            height={160}
            centerLabel={t("dashboard.readings")}
            data={(Object.keys(BP_COLORS) as (keyof typeof BP_COLORS)[]).map((k) => ({
              key: k,
              label: t(`dashboard.bp.${k}`),
              value: bloodPressure[k],
              color: BP_COLORS[k],
            }))}
          />
          <p className={styles.note}>{t("dashboard.bp.note")}</p>
        </div>
      )}
    </QueryState>
  );
}

export function ClinicalBmi({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useClinicalInsights(range);
  return (
    <QueryState query={q} isEmpty={(d) => Object.values(d.bmi).every((v) => v === 0)}>
      {({ bmi }) => {
        const total = bmi.UNDER + bmi.NORMAL + bmi.OVER + bmi.OBESE;
        return (
          <div className={styles.stackCol}>
            <GaugeChart
              value={shareOf(bmi.NORMAL, total)}
              tone="success"
              label={t("dashboard.bmi.healthyShare")}
            />
            <StackBar
              parts={[
                {
                  key: "u",
                  label: t("dashboard.bmi.UNDER"),
                  value: bmi.UNDER,
                  color: "var(--viz-1)",
                },
                {
                  key: "n",
                  label: t("dashboard.bmi.NORMAL"),
                  value: bmi.NORMAL,
                  color: "var(--color-success)",
                },
                {
                  key: "o",
                  label: t("dashboard.bmi.OVER"),
                  value: bmi.OVER,
                  color: "var(--color-warning)",
                },
                {
                  key: "b",
                  label: t("dashboard.bmi.OBESE"),
                  value: bmi.OBESE,
                  color: "var(--color-error)",
                },
              ]}
            />
          </div>
        );
      }}
    </QueryState>
  );
}

export function ClinicalBodyRegions({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useClinicalInsights(range);
  return (
    <QueryState
      query={q}
      isEmpty={(d) => d.bodyRegions.length === 0}
      emptyText={t("dashboard.noFindings")}
    >
      {({ bodyRegions }) => (
        <RankedBars
          ranked
          rows={bodyRegions.map((r) => ({
            key: r.region,
            label: t(`anatomy.regions.${r.region}`),
            value: r.count,
            color: "var(--viz-8)",
          }))}
        />
      )}
    </QueryState>
  );
}

export function ClinicalDepartments({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useClinicalInsights(range);
  const series = [
    { key: "visits", label: t("dashboard.kpi.encounters"), color: "var(--viz-1)" },
    { key: "patients", label: t("dashboard.patientsLabel"), color: "var(--viz-2)" },
  ] as const;
  return (
    <QueryState query={q} isEmpty={(d) => d.departments.length === 0}>
      {({ departments }) => (
        <div className={styles.stackCol}>
          <Legend
            inline
            items={series.map((s) => ({ key: s.key, label: s.label, color: s.color }))}
          />
          <ResponsiveContainer width="100%" height={230}>
            <BarChart
              data={departments}
              margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
              barGap={2}
            >
              <CartesianGrid {...GRID} />
              <XAxis dataKey="code" {...AXIS} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const d = payload?.[0]?.payload as
                    (typeof departments)[number] | undefined;
                  if (!active || !d) return null;
                  return (
                    <ChartTooltip
                      title={d.name}
                      rows={series.map((s) => ({
                        color: s.color,
                        label: s.label,
                        value: f.n(d[s.key]),
                      }))}
                    />
                  );
                }}
              />
              {series.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  fill={s.color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={!reducedMotion}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </QueryState>
  );
}

// ─── Lab ────────────────────────────────────────────────────────

// The nurse's own department queue (all departments for others)
export function LabQueue() {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const profile = useMyStaffProfile();
  const q = useLabStats(profile.data?.department?.id ?? undefined, !profile.isLoading);
  return (
    <QueryState query={q}>
      {(d) => (
        <div className={styles.split}>
          <div className={styles.stackCol}>
            <div className={styles.facts}>
              <Fact label={t("dashboard.lab.waiting")} value={f.n(d.open.ordered)} />
              <Fact label={t("dashboard.lab.collected")} value={f.n(d.open.collected)} />
              <Fact label={t("dashboard.lab.urgent")} value={f.n(d.open.urgent)} />
              <Fact label={t("dashboard.lab.doneToday")} value={f.n(d.completedToday)} />
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart
                data={d.daily.map((x) => ({
                  ...x,
                  normal: x.completed - x.abnormal,
                  label: f.day(x.date),
                }))}
                margin={{ top: 4, right: 0, bottom: 0, left: -24 }}
              >
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={16} />
                <YAxis {...AXIS} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--color-hover)" }}
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload as
                      { label: string; normal: number; abnormal: number } | undefined;
                    if (!active || !r) return null;
                    return (
                      <ChartTooltip
                        title={r.label}
                        rows={[
                          {
                            color: "var(--viz-3)",
                            label: t("dashboard.lab.normal"),
                            value: r.normal,
                          },
                          {
                            color: "var(--color-error)",
                            label: t("dashboard.lab.abnormal"),
                            value: r.abnormal,
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="normal"
                  stackId="a"
                  fill="var(--viz-3)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="abnormal"
                  stackId="a"
                  fill="var(--color-error)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.stackCol}>
            <GaugeChart
              value={d.abnormalPercent}
              tone={(d.abnormalPercent ?? 0) > 40 ? "error" : "warning"}
              label={t("dashboard.lab.abnormalShare")}
            />
            <p className={styles.note} style={{ textAlign: "center" }}>
              {t("dashboard.lab.turnaround", {
                value: f.minutes(d.avgTurnaroundMinutes),
              })}
              {" · "}
              {t("dashboard.lab.done30", { count: d.completed30d })}
            </p>
          </div>
        </div>
      )}
    </QueryState>
  );
}

export function LabTests({ range }: WidgetProps) {
  const { t } = useTranslation();
  const name = useLocalName();
  const q = useClinicalInsights(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.labTests.length === 0}>
      {({ labTests }) => (
        <div className={styles.stackCol}>
          <Legend
            inline
            items={[
              {
                key: "n",
                label: t("dashboard.lab.normalOrWaiting"),
                color: "var(--viz-1)",
              },
              {
                key: "a",
                label: t("dashboard.lab.abnormal"),
                color: "var(--color-error)",
              },
            ]}
          />
          <RankedBars
            rows={labTests.map((l) => ({
              key: l.code,
              label: name(l),
              value: l.count,
              sub: l.abnormal
                ? `· ${t("dashboard.lab.abnormalCount", { count: l.abnormal })}`
                : undefined,
              segments: [
                {
                  value: l.count - l.abnormal,
                  color: "var(--viz-1)",
                  label: t("dashboard.lab.normalOrWaiting"),
                },
                {
                  value: l.abnormal,
                  color: "var(--color-error)",
                  label: t("dashboard.lab.abnormal"),
                },
              ],
            }))}
          />
        </div>
      )}
    </QueryState>
  );
}
