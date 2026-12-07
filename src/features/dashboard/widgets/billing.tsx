import {
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@components/charts/ChartTooltip";
import { DonutChart } from "@components/charts/DonutChart";
import { GaugeChart } from "@components/charts/GaugeChart";
import { KpiTile } from "@components/charts/KpiTile";
import { RankedBars } from "@components/charts/RankedBars";
import { StackBar } from "@components/charts/StackBar";
import { AXIS, GRID, changePercent, shareOf, viz } from "@components/charts/viz";
import kit from "@components/charts/ChartKit.module.css";
import { useRevenue } from "@features/billing/hooks/useInvoices";
import { useTheme } from "@lib/theme/useTheme";
import { Fact } from "../components/Fact";
import { QueryState } from "../components/QueryState";
import styles from "../components/Dashboard.module.css";
import { useFmt, useLocalName } from "../model/format";
import { bucketDaily } from "../model/series";
import type { WidgetProps } from "./types";

const num = Number;

export function BillingKpis({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q}>
      {(d) => (
        <div className={kit.kpis}>
          <KpiTile
            icon={<WalletOutlined />}
            label={t("dashboard.kpi.collected")}
            value={f.money(d.collected)}
            delta={{
              percent: changePercent(num(d.collected), num(d.collectedPrevious)),
              label: t("dashboard.vsPrevious"),
            }}
            spark={bucketDaily(
              d.daily,
              (x) => x.date,
              (x) => num(x.amount),
              20,
            ).map((b) => b.value)}
          />
          <KpiTile
            icon={<FileDoneOutlined />}
            label={t("dashboard.kpi.invoiced")}
            value={f.money(d.invoiced)}
            hint={t("dashboard.kpi.avgInvoice", { value: f.money(d.averageInvoice) })}
          />
          <KpiTile
            icon={<ClockCircleOutlined />}
            label={t("dashboard.kpi.outstanding")}
            value={f.money(d.outstanding.amount)}
            hint={t("dashboard.kpi.invoices", { count: d.outstanding.count })}
          />
          <KpiTile
            icon={<ExclamationCircleOutlined />}
            label={t("dashboard.kpi.overdue")}
            value={f.money(d.overdue.amount)}
            hint={t("dashboard.kpi.invoices", { count: d.overdue.count })}
          />
        </div>
      )}
    </QueryState>
  );
}

// Money taken per month, the last 12 months; this month in the accent
export function BillingMonthly({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => d.monthly.every((m) => num(m.amount) === 0)}>
      {({ monthly }) => {
        const rows = monthly.map((m) => ({
          label: f.month(m.month),
          title: f.monthLong(m.month),
          amount: num(m.amount),
        }));
        return (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} />
              <YAxis {...AXIS} tickFormatter={f.moneyShort} width={64} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.title}
                      rows={[
                        { label: t("dashboard.kpi.collected"), value: f.money(r.amount) },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="amount"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                isAnimationActive={!reducedMotion}
              >
                {rows.map((r, i) => (
                  <Cell
                    key={r.label}
                    fill={
                      i === rows.length - 1
                        ? "var(--color-primary)"
                        : "color-mix(in oklab, var(--color-primary) 45%, var(--color-card))"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      }}
    </QueryState>
  );
}

export function BillingDaily({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const id = useId().replace(/:/g, "");
  const { reducedMotion } = useTheme();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => num(d.collected) === 0}>
      {({ daily }) => {
        const rows = bucketDaily(
          daily,
          (x) => x.date,
          (x) => num(x.amount),
          45,
        ).map((b) => ({
          label: b.label,
          title: b.title,
          amount: Math.round(b.value * 100) / 100,
        }));
        return (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`m-${id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--viz-3)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--viz-3)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} minTickGap={24} />
              <YAxis {...AXIS} tickFormatter={f.moneyShort} width={64} />
              <Tooltip
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.title}
                      rows={[
                        {
                          color: "var(--viz-3)",
                          label: t("dashboard.kpi.collected"),
                          value: f.money(r.amount),
                        },
                      ]}
                    />
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="var(--viz-3)"
                strokeWidth={2}
                fill={`url(#m-${id})`}
                isAnimationActive={!reducedMotion}
              />
            </AreaChart>
          </ResponsiveContainer>
        );
      }}
    </QueryState>
  );
}

export function BillingMethods({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => num(d.collected) === 0}>
      {({ byMethod, collected }) => (
        <DonutChart
          height={160}
          formatValue={f.money}
          centerValue={f.moneyShort(num(collected))}
          centerLabel={t("dashboard.kpi.collected")}
          data={(["CASH", "CARD", "BANK_TRANSFER"] as const).map((k, i) => ({
            key: k,
            label: t(`invoices.methods.${k}`),
            value: num(byMethod[k]),
            color: viz(i),
          }))}
        />
      )}
    </QueryState>
  );
}

const INVOICE_COLORS = {
  PAID: "var(--color-success)",
  PARTIALLY_PAID: "var(--viz-4)",
  ISSUED: "var(--viz-1)",
  DRAFT: "var(--color-status-cancelled)",
  CANCELLED: "var(--color-error)",
} as const;

export function BillingInvoiceStatus({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState
      query={q}
      isEmpty={(d) => Object.values(d.invoiceStatus).every((v) => v === 0)}
    >
      {({ invoiceStatus }) => (
        <StackBar
          parts={(Object.keys(INVOICE_COLORS) as (keyof typeof INVOICE_COLORS)[]).map(
            (k) => ({
              key: k,
              label: t(`invoices.status.${k}`),
              value: invoiceStatus[k],
              color: INVOICE_COLORS[k],
            }),
          )}
        />
      )}
    </QueryState>
  );
}

// Unpaid money by days past due: one hue getting warmer with age
export function BillingAging({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useRevenue(range.from, range.to);
  const tone = [
    "var(--viz-1)",
    "var(--viz-4)",
    "var(--viz-2)",
    "var(--color-error)",
    "var(--viz-8)",
  ];
  return (
    <QueryState
      query={q}
      isEmpty={(d) => d.outstanding.count === 0}
      emptyText={t("dashboard.nothingOwed")}
    >
      {({ aging }) => {
        const rows = aging.map((a, i) => ({
          label: t(`dashboard.aging.${a.bucket}`),
          amount: num(a.amount),
          count: a.count,
          color: tone[i],
        }));
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} interval={0} fontSize={11} />
              <YAxis {...AXIS} tickFormatter={f.moneyShort} width={60} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.label}
                      rows={[
                        {
                          color: r.color,
                          label: t("dashboard.owed"),
                          value: f.money(r.amount),
                        },
                        { label: t("dashboard.invoicesLabel"), value: f.n(r.count) },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="amount"
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
                isAnimationActive={!reducedMotion}
              >
                {rows.map((r) => (
                  <Cell key={r.label} fill={r.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      }}
    </QueryState>
  );
}

export function BillingServices({ range }: WidgetProps) {
  const f = useFmt();
  const name = useLocalName();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => d.topServices.length === 0}>
      {({ topServices }) => (
        <RankedBars
          ranked
          formatValue={f.money}
          rows={topServices.map((s) => ({
            key: s.code,
            label: name(s),
            value: num(s.amount),
            sub: `· ×${s.count}`,
            color: "var(--viz-7)",
          }))}
        />
      )}
    </QueryState>
  );
}

export function BillingDepartments({ range }: WidgetProps) {
  const f = useFmt();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => d.byDepartment.length === 0}>
      {({ byDepartment, collected }) => (
        <RankedBars
          formatValue={f.money}
          rows={byDepartment.map((d, i) => ({
            key: d.name,
            label: d.name,
            value: num(d.amount),
            sub: `· ${shareOf(num(d.amount), num(collected))}%`,
            color: viz(i),
          }))}
        />
      )}
    </QueryState>
  );
}

// Collected ÷ invoiced in the period, with the days it takes to get paid
export function BillingCollection({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useRevenue(range.from, range.to);
  return (
    <QueryState query={q} isEmpty={(d) => num(d.invoiced) === 0}>
      {(d) => {
        const rate = Math.min(100, shareOf(num(d.collected), num(d.invoiced)));
        return (
          <div className={styles.stackCol}>
            <GaugeChart
              value={rate}
              tone={rate >= 80 ? "success" : rate >= 50 ? "warning" : "error"}
              label={t("dashboard.collectionRate")}
            />
            <div className={styles.facts}>
              <Fact label={t("dashboard.daysToPay")} value={f.days(d.avgDaysToPay)} />
              <Fact
                label={t("dashboard.discounts")}
                value={f.money(d.discounts.amount)}
              />
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}
