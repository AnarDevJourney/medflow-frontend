import {
  AlertOutlined,
  MedicineBoxOutlined,
  TeamOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@components/charts/ChartTooltip";
import { DonutChart } from "@components/charts/DonutChart";
import { KpiTile } from "@components/charts/KpiTile";
import { PyramidChart } from "@components/charts/PyramidChart";
import { RankedBars } from "@components/charts/RankedBars";
import { StackBar } from "@components/charts/StackBar";
import { AXIS, GRID, changePercent, shareOf, viz } from "@components/charts/viz";
import kit from "@components/charts/ChartKit.module.css";
import { usePatientStats } from "@features/patients/hooks/usePatients";
import { bloodTypeLabel } from "@features/patients/utils/patient";
import type { BloodType } from "@models/enums";
import { useTheme } from "@lib/theme/useTheme";
import { QueryState } from "../components/QueryState";
import styles from "../components/Dashboard.module.css";
import { useFmt } from "../model/format";

export function PatientKpis() {
  const { t } = useTranslation();
  const f = useFmt();
  const stats = usePatientStats();
  return (
    <QueryState query={stats}>
      {({ totals, monthly, allergies, conditions }) => (
        <div className={kit.kpis}>
          <KpiTile
            icon={<TeamOutlined />}
            label={t("dashboard.kpi.activePatients")}
            value={f.n(totals.active)}
            hint={t("dashboard.kpi.inactive", { count: totals.inactive })}
            spark={monthly.map((m) => m.count)}
          />
          <KpiTile
            icon={<UserAddOutlined />}
            label={t("dashboard.kpi.newThisMonth")}
            value={f.n(totals.newThisMonth)}
            delta={{
              percent: changePercent(totals.newThisMonth, totals.newLastMonth),
              label: t("dashboard.vsLastMonth"),
            }}
          />
          <KpiTile
            icon={<AlertOutlined />}
            label={t("dashboard.kpi.withAllergies")}
            value={f.n(allergies.patients)}
            hint={t("dashboard.kpi.ofActive", {
              value: shareOf(allergies.patients, totals.active),
            })}
          />
          <KpiTile
            icon={<MedicineBoxOutlined />}
            label={t("dashboard.kpi.chronic")}
            value={f.n(conditions.active)}
            hint={t("dashboard.kpi.resolved", { count: conditions.resolved })}
          />
        </div>
      )}
    </QueryState>
  );
}

export function PatientGrowth() {
  const { t } = useTranslation();
  const f = useFmt();
  const id = useId().replace(/:/g, "");
  const { reducedMotion } = useTheme();
  const stats = usePatientStats();
  return (
    <QueryState query={stats} isEmpty={(d) => d.totals.active + d.totals.inactive === 0}>
      {({ monthly }) => {
        const rows = monthly.map((m) => ({
          ...m,
          label: f.month(m.month),
          title: f.monthLong(m.month),
        }));
        return (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <defs>
                <linearGradient id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.title}
                      rows={[{ label: t("dashboard.newPatients"), value: f.n(r.count) }]}
                    />
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="var(--color-primary)"
                strokeWidth={2}
                fill={`url(#g-${id})`}
                dot={{ r: 3, fill: "var(--color-card)", strokeWidth: 2 }}
                activeDot={{ r: 5 }}
                isAnimationActive={!reducedMotion}
              />
            </AreaChart>
          </ResponsiveContainer>
        );
      }}
    </QueryState>
  );
}

export function PatientPyramid() {
  const { t } = useTranslation();
  const stats = usePatientStats();
  return (
    <QueryState query={stats} isEmpty={(d) => d.totals.active === 0}>
      {({ pyramid, gender }) => (
        <div className={styles.stackCol}>
          <PyramidChart
            leftLabel={t("dashboard.sex.male", { count: gender.MALE })}
            rightLabel={t("dashboard.sex.female", { count: gender.FEMALE })}
            rows={pyramid.map((p) => ({
              key: p.band,
              label: p.band,
              left: p.male,
              right: p.female,
            }))}
          />
          <p className={styles.note}>{t("dashboard.ageYears")}</p>
        </div>
      )}
    </QueryState>
  );
}

export function PatientBloodTypes() {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const stats = usePatientStats();
  return (
    <QueryState query={stats} isEmpty={(d) => d.totals.active === 0}>
      {({ bloodTypes }) => {
        const rows = bloodTypes.map((b) => ({
          ...b,
          label: b.type === "UNKNOWN" ? "?" : bloodTypeLabel(b.type as BloodType),
          title:
            b.type === "UNKNOWN"
              ? t("dashboard.unknown")
              : bloodTypeLabel(b.type as BloodType),
        }));
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} interval={0} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.title}
                      rows={[
                        { label: t("dashboard.patientsLabel"), value: f.n(r.count) },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="count"
                fill="var(--viz-8)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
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

export function PatientAllergies() {
  const { t } = useTranslation();
  const stats = usePatientStats();
  return (
    <QueryState
      query={stats}
      isEmpty={(d) => Object.values(d.allergies.byCategory).every((v) => v === 0)}
      emptyText={t("dashboard.noAllergies")}
    >
      {({ allergies }) => (
        <div className={styles.stackCol}>
          <DonutChart
            height={150}
            centerLabel={t("dashboard.allergiesLabel")}
            data={(["DRUG", "FOOD", "ENVIRONMENTAL", "OTHER"] as const).map((k, i) => ({
              key: k,
              label: t(`clinical.category.${k}`),
              value: allergies.byCategory[k],
              color: viz(i),
            }))}
          />
          <div>
            <h3 className={styles.subheading}>{t("dashboard.bySeverity")}</h3>
            <StackBar
              parts={(["MILD", "MODERATE", "SEVERE"] as const).map((k) => ({
                key: k,
                label: t(`clinical.severity.${k}`),
                value: allergies.bySeverity[k],
                color:
                  k === "SEVERE"
                    ? "var(--color-error)"
                    : k === "MODERATE"
                      ? "var(--color-warning)"
                      : "var(--color-success)",
              }))}
            />
          </div>
        </div>
      )}
    </QueryState>
  );
}

export function PatientConditions() {
  const { t } = useTranslation();
  const stats = usePatientStats();
  return (
    <QueryState
      query={stats}
      isEmpty={(d) => d.conditions.top.length === 0}
      emptyText={t("dashboard.noConditions")}
    >
      {({ conditions }) => (
        <RankedBars
          ranked
          rows={conditions.top.map((c) => ({
            key: `${c.icd10Code ?? ""}${c.name}`,
            label: c.icd10Code ? `${c.name} · ${c.icd10Code}` : c.name,
            value: c.count,
            color: "var(--viz-7)",
          }))}
        />
      )}
    </QueryState>
  );
}
