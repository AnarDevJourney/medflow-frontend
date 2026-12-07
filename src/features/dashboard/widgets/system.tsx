import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  FieldTimeOutlined,
  HistoryOutlined,
  ScheduleOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarHeatmap } from "@components/charts/CalendarHeatmap";
import { ChartTooltip } from "@components/charts/ChartTooltip";
import { DonutChart } from "@components/charts/DonutChart";
import { GaugeChart } from "@components/charts/GaugeChart";
import { KpiTile } from "@components/charts/KpiTile";
import { Legend } from "@components/charts/Legend";
import { RankedBars } from "@components/charts/RankedBars";
import { StackBar } from "@components/charts/StackBar";
import { AXIS, GRID, changePercent, viz } from "@components/charts/viz";
import kit from "@components/charts/ChartKit.module.css";
import { NAV_ITEMS } from "@components/layout/navigation";
import { useDoctorAppointmentStats } from "@features/appointments/hooks/useAppointments";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { api } from "@lib/api/client";
import { ApiError } from "@lib/api/errors";
import dayjs from "@lib/dayjs";
import { useTheme } from "@lib/theme/useTheme";
import { ALL_ROLES } from "@models/enums";
import { Fact } from "../components/Fact";
import { QueryState } from "../components/QueryState";
import styles from "../components/Dashboard.module.css";
import { useFileStats, useHistoryStats, useStaffStats } from "../hooks/useDashboardData";
import { useFmt } from "../model/format";
import { bucketDaily, weekdayName } from "../model/series";
import type { WidgetProps } from "./types";

// ─── Staff ──────────────────────────────────────────────────────

export function StaffComposition() {
  const { t } = useTranslation();
  const q = useStaffStats();
  return (
    <QueryState query={q} isEmpty={(d) => d.totals.active === 0}>
      {({ byRole, totals }) => (
        <div className={styles.stackCol}>
          <DonutChart
            height={160}
            centerLabel={t("dashboard.activeStaff")}
            data={ALL_ROLES.map((r, i) => ({
              key: r,
              label: t(`roles.${r}`),
              value: byRole[r],
              color: viz(i),
            }))}
          />
          <div className={styles.facts}>
            <Fact label={t("dashboard.staff.invited")} value={String(totals.invited)} />
            <Fact
              label={t("dashboard.staff.awayToday")}
              value={String(totals.awayToday)}
            />
          </div>
        </div>
      )}
    </QueryState>
  );
}

export function StaffDepartments() {
  const { t } = useTranslation();
  const { reducedMotion } = useTheme();
  const q = useStaffStats();
  const roles = ALL_ROLES.map((r, i) => ({
    key: r,
    label: t(`roles.${r}`),
    color: viz(i),
  }));
  return (
    <QueryState query={q} isEmpty={(d) => d.departments.length === 0}>
      {({ departments }) => (
        <div className={styles.stackCol}>
          <Legend
            inline
            items={roles.map((r) => ({ key: r.key, label: r.label, color: r.color }))}
          />
          <ResponsiveContainer
            width="100%"
            height={Math.max(160, departments.length * 40)}
          >
            <BarChart
              data={departments}
              layout="vertical"
              margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
            >
              <CartesianGrid {...GRID} vertical horizontal={false} />
              <XAxis type="number" {...AXIS} allowDecimals={false} />
              <YAxis type="category" dataKey="name" {...AXIS} width={140} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const d = payload?.[0]?.payload as
                    (typeof departments)[number] | undefined;
                  if (!active || !d) return null;
                  return (
                    <ChartTooltip
                      title={d.name}
                      rows={roles
                        .filter((r) => d[r.key])
                        .map((r) => ({
                          color: r.color,
                          label: r.label,
                          value: d[r.key],
                        }))}
                    />
                  );
                }}
              />
              {roles.map((r, i) => (
                <Bar
                  key={r.key}
                  dataKey={r.key}
                  stackId="s"
                  fill={r.color}
                  stroke="var(--color-card)"
                  strokeWidth={1}
                  radius={i === roles.length - 1 ? [0, 4, 4, 0] : 0}
                  barSize={18}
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

export function StaffCoverage() {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useStaffStats();
  return (
    <QueryState query={q} isEmpty={(d) => d.coverage.every((c) => c.hours === 0)}>
      {({ coverage }) => {
        const rows = coverage.map((c) => ({
          ...c,
          label: weekdayName(c.weekday),
          title: weekdayName(c.weekday, "dddd"),
        }));
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} />
              <YAxis {...AXIS} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={r.title}
                      rows={[
                        { label: t("dashboard.staff.hours"), value: f.n(r.hours) },
                        { label: t("dashboard.staff.doctors"), value: f.n(r.doctors) },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="hours"
                fill="var(--viz-1)"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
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

const TIME_OFF_COLORS = {
  VACATION: "var(--viz-1)",
  SICK_LEAVE: "var(--viz-8)",
  DAY_OFF: "var(--viz-4)",
  TRAINING: "var(--viz-7)",
} as const;

export function StaffTimeOff() {
  const { t } = useTranslation();
  const q = useStaffStats();
  return (
    <QueryState query={q}>
      {({ upcomingTimeOff, timeOffDays }) => (
        <div className={styles.stackCol}>
          <div>
            <h3 className={styles.subheading}>{t("dashboard.staff.daysThisYear")}</h3>
            <StackBar
              formatValue={(v) => t("dashboard.units.days", { count: v, value: v })}
              parts={(
                Object.keys(TIME_OFF_COLORS) as (keyof typeof TIME_OFF_COLORS)[]
              ).map((k) => ({
                key: k,
                label: t(`timeOff.types.${k}`),
                value: timeOffDays[k],
                color: TIME_OFF_COLORS[k],
              }))}
            />
          </div>
          <div>
            <h3 className={styles.subheading}>{t("dashboard.staff.next30")}</h3>
            {upcomingTimeOff.length === 0 ? (
              <p className={styles.note}>{t("dashboard.staff.nobodyAway")}</p>
            ) : (
              <ul className={styles.list}>
                {upcomingTimeOff.map((o) => (
                  <li key={`${o.name}${o.startDate}`} className={styles.listRow}>
                    <span
                      className={kit.swatch}
                      style={{ background: TIME_OFF_COLORS[o.type] }}
                      aria-hidden
                    />
                    <span className={styles.listMain}>
                      <span>{o.name}</span>
                      <span className={styles.listSub}>
                        {t(`roles.${o.role}`)}
                        {o.department ? ` · ${o.department}` : ""} ·{" "}
                        {t(`timeOff.types.${o.type}`)}
                      </span>
                    </span>
                    <span className={styles.listSub}>
                      {dayjs(o.startDate).format("D MMM")}
                      {o.endDate !== o.startDate &&
                        ` – ${dayjs(o.endDate).format("D MMM")}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </QueryState>
  );
}

// ─── Files ──────────────────────────────────────────────────────

export function FileStorage({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useFileStats(range);
  return (
    <QueryState
      query={q}
      isEmpty={(d) => d.totals.files === 0 && d.totals.uploadedInPeriod === 0}
    >
      {({ totals, byCategory, byKind, daily }) => {
        const rows = bucketDaily(
          daily,
          (d) => d.date,
          (d) => d.files,
          31,
        ).map((b) => ({
          label: b.label,
          title: b.title,
          files: b.value,
        }));
        return (
          <div className={styles.stackCol}>
            <div className={styles.facts}>
              <Fact label={t("dashboard.files.stored")} value={f.n(totals.files)} />
              <Fact label={t("dashboard.files.size")} value={f.bytes(totals.bytes)} />
              <Fact
                label={t("dashboard.files.uploaded")}
                value={f.n(totals.uploadedInPeriod)}
              />
              <Fact
                label={t("dashboard.files.deleted")}
                value={f.n(totals.deletedInPeriod)}
              />
            </div>
            <div>
              <h3 className={styles.subheading}>{t("dashboard.files.byCategory")}</h3>
              <StackBar
                formatValue={f.bytes}
                parts={byCategory.map((c, i) => ({
                  key: c.category,
                  label: t(`files.categories.${c.category}`),
                  value: c.bytes,
                  color: viz(i),
                }))}
              />
            </div>
            <div
              className={kit.legendInline}
              style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
            >
              {byKind.map((k) => (
                <span key={k.kind} className={styles.kindTag}>
                  {t(`dashboard.files.kinds.${k.kind}`)} · {f.n(k.files)}
                </span>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={110}>
              <BarChart data={rows} margin={{ top: 4, right: 0, bottom: 0, left: -28 }}>
                <XAxis dataKey="label" {...AXIS} minTickGap={20} />
                <YAxis {...AXIS} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--color-hover)" }}
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                    if (!active || !r) return null;
                    return (
                      <ChartTooltip
                        title={r.title}
                        rows={[{ label: t("dashboard.files.uploaded"), value: r.files }]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="files"
                  fill="var(--viz-1)"
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      }}
    </QueryState>
  );
}

// ─── Activity (audit log, emails, notifications) ────────────────

export function ActivityCalendar({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const q = useHistoryStats(range);
  return (
    <QueryState query={q}>
      {({ calendar, totals }) => (
        <div className={styles.stackCol}>
          <div className={kit.kpis}>
            <KpiTile
              icon={<HistoryOutlined />}
              label={t("dashboard.activity.events")}
              value={f.n(totals.events)}
              delta={{
                percent: changePercent(totals.events, totals.eventsPrevious),
                label: t("dashboard.vsPrevious"),
              }}
            />
            <KpiTile
              icon={<CalendarOutlined />}
              label={t("dashboard.activity.activeUsers")}
              value={f.n(totals.actors)}
            />
          </div>
          <CalendarHeatmap
            days={calendar}
            weekdayLabels={[1, 2, 3, 4, 5, 6, 7].map((d) => weekdayName(d))}
            cellLabel={(date, count) =>
              t("dashboard.activity.dayCell", { date: f.dayLong(date), count })
            }
            lessLabel={t("dashboard.less")}
            moreLabel={t("dashboard.more")}
          />
        </div>
      )}
    </QueryState>
  );
}

export function ActivitySources({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useHistoryStats(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.bySource.length === 0}>
      {({ bySource, byRole }) => (
        <div className={styles.stackCol}>
          <RankedBars
            rows={bySource.map((s, i) => ({
              key: s.source,
              label: t(`history.sources.${s.source}`, {
                defaultValue: t("dashboard.activity.otherSource"),
              }),
              value: s.count,
              color: viz(i),
            }))}
            max={8}
          />
          <div>
            <h3 className={styles.subheading}>{t("dashboard.activity.byRole")}</h3>
            <StackBar
              parts={byRole.map((r) => ({
                key: r.role,
                label: r.role === "SYSTEM" ? t("history.system") : t(`roles.${r.role}`),
                value: r.count,
                color:
                  r.role === "SYSTEM"
                    ? "var(--color-status-cancelled)"
                    : viz(ALL_ROLES.indexOf(r.role as never)),
              }))}
            />
          </div>
        </div>
      )}
    </QueryState>
  );
}

// Hour-of-day profile; the busiest hour in the accent
export function ActivityHourly({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useHistoryStats(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.totals.events === 0}>
      {({ hourly }) => {
        const peak = Math.max(...hourly.map((h) => h.count));
        const rows = hourly.map((h) => ({
          ...h,
          label: String(h.hour).padStart(2, "0"),
        }));
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} interval={2} />
              <YAxis {...AXIS} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--color-hover)" }}
                content={({ active, payload }) => {
                  const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !r) return null;
                  return (
                    <ChartTooltip
                      title={`${r.label}:00 – ${r.label}:59`}
                      rows={[
                        { label: t("dashboard.activity.events"), value: f.n(r.count) },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                dataKey="count"
                radius={[3, 3, 0, 0]}
                isAnimationActive={!reducedMotion}
              >
                {rows.map((r) => (
                  <Cell
                    key={r.hour}
                    fill={
                      r.count === peak && peak > 0
                        ? "var(--color-primary)"
                        : "color-mix(in oklab, var(--color-primary) 40%, var(--color-card))"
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

export function ActivityActors({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useHistoryStats(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.topActors.length === 0}>
      {({ topActors }) => (
        <RankedBars
          ranked
          rows={topActors.map((a) => ({
            key: a.name,
            label: a.role ? `${a.name} · ${t(`roles.${a.role}`)}` : a.name,
            value: a.count,
          }))}
        />
      )}
    </QueryState>
  );
}

export function ActivityEmails({ range }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useHistoryStats(range);
  return (
    <QueryState
      query={q}
      isEmpty={(d) =>
        d.emails.byStatus.SENT + d.emails.byStatus.FAILED + d.emails.byStatus.QUEUED === 0
      }
    >
      {({ emails }) => {
        const { SENT, FAILED, QUEUED } = emails.byStatus;
        const rows = bucketDaily<
          (typeof emails.daily)[number],
          { sent: number; failed: number }
        >(
          emails.daily,
          (d) => d.date,
          (d) => d,
          31,
          (items) => ({
            sent: items.reduce((s, d) => s + d.sent, 0),
            failed: items.reduce((s, d) => s + d.failed, 0),
          }),
        ).map((b) => ({ label: b.label, title: b.title, ...b.value }));
        return (
          <div className={styles.stackCol}>
            <div className={styles.facts}>
              <Fact label={t("history.emailStatus.SENT")} value={f.n(SENT)} />
              <Fact label={t("history.emailStatus.FAILED")} value={f.n(FAILED)} />
              <Fact label={t("history.emailStatus.QUEUED")} value={f.n(QUEUED)} />
            </div>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={rows} margin={{ top: 4, right: 0, bottom: 0, left: -28 }}>
                <XAxis dataKey="label" {...AXIS} minTickGap={20} />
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
                          {
                            color: "var(--color-success)",
                            label: t("history.emailStatus.SENT"),
                            value: r.sent,
                          },
                          {
                            color: "var(--color-error)",
                            label: t("history.emailStatus.FAILED"),
                            value: r.failed,
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="sent"
                  stackId="e"
                  fill="var(--color-success)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="failed"
                  stackId="e"
                  fill="var(--color-error)"
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
            <div>
              <h3 className={styles.subheading}>{t("dashboard.activity.byTemplate")}</h3>
              <RankedBars
                rows={emails.byTemplate.map((e) => ({
                  key: e.template,
                  label: t(`history.emailTemplates.${e.template}`, {
                    defaultValue: e.template,
                  }),
                  value: e.count,
                  color: "var(--viz-3)",
                }))}
              />
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}

export function ActivityNotifications({ range }: WidgetProps) {
  const { t } = useTranslation();
  const q = useHistoryStats(range);
  return (
    <QueryState query={q} isEmpty={(d) => d.notifications.total === 0}>
      {({ notifications }) => (
        <div className={styles.split}>
          <GaugeChart
            value={notifications.readRate}
            tone="primary"
            label={t("dashboard.activity.readRate", { count: notifications.total })}
          />
          <RankedBars
            rows={notifications.byType.map((n, i) => ({
              key: n.type,
              label: t(`notificationTypes.${n.type}.label`, { defaultValue: n.type }),
              value: n.count,
              color: viz(i),
            }))}
          />
        </div>
      )}
    </QueryState>
  );
}

// ─── System health (gateway /health) ────────────────────────────

interface Health {
  status: "ok" | "error";
  checks: Record<string, { status: "up" | "down"; latencyMs?: number }>;
}

export function SystemHealth() {
  const { t } = useTranslation();
  const q = useQuery({
    queryKey: ["system", "health"],
    queryFn: async () => {
      try {
        return (await api.get<Health>("/health")).data;
      } catch (error) {
        // 503 still carries the per-service checks
        if (
          error instanceof ApiError &&
          error.details &&
          typeof error.details === "object"
        ) {
          return error.details as unknown as Health;
        }
        throw error;
      }
    },
    refetchInterval: 30_000,
  });
  return (
    <QueryState query={q}>
      {({ checks }) => {
        const entries = Object.entries(checks ?? {});
        const down = entries.filter(([, c]) => c.status !== "up").length;
        const max = Math.max(...entries.map(([, c]) => c.latencyMs ?? 0), 1);
        return (
          <div className={styles.stackCol}>
            <p className={styles.note} style={{ fontSize: "var(--font-size-sm)" }}>
              {down === 0 ? (
                <>
                  <CheckCircleFilled style={{ color: "var(--color-success)" }} />{" "}
                  {t("dashboard.health.allUp")}
                </>
              ) : (
                <>
                  <CloseCircleFilled style={{ color: "var(--color-error)" }} />{" "}
                  {t("dashboard.health.down", { count: down })}
                </>
              )}
            </p>
            <ul className={styles.list}>
              {entries.map(([name, c]) => (
                <li key={name} className={styles.listRow}>
                  {c.status === "up" ? (
                    <CheckCircleFilled
                      style={{ color: "var(--color-success)" }}
                      aria-label={t("dashboard.health.up")}
                    />
                  ) : (
                    <CloseCircleFilled
                      style={{ color: "var(--color-error)" }}
                      aria-label={t("dashboard.health.downOne")}
                    />
                  )}
                  <span className={styles.listMain}>
                    <span>
                      {t(`dashboard.health.services.${name}`, { defaultValue: name })}
                    </span>
                  </span>
                  <span
                    className={kit.rankedTrack}
                    style={{ width: 80, gridColumn: "auto" }}
                    aria-hidden
                  >
                    <span
                      className={kit.rankedFill}
                      style={{
                        width: `${((c.latencyMs ?? 0) / max) * 100}%`,
                        background: "var(--viz-1)",
                      }}
                    />
                  </span>
                  <span
                    className={styles.listSub}
                    style={{ minWidth: 48, textAlign: "right" }}
                  >
                    {c.latencyMs !== undefined ? `${c.latencyMs} ms` : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      }}
    </QueryState>
  );
}

// ─── General ────────────────────────────────────────────────────

export function QuickAccess() {
  const { t } = useTranslation();
  const can = useCan();
  const pages = NAV_ITEMS.filter(
    (item) => item.key !== "dashboard" && can(item.permission),
  );
  return (
    <div className={styles.tiles}>
      {pages.map((item) => (
        <Link key={item.key} to={item.path} className={styles.tile}>
          <span className={styles.tileIcon} aria-hidden="true">
            {item.icon}
          </span>
          <span className={styles.tileLabel}>{t(item.labelKey)}</span>
          <ArrowRightOutlined className={styles.tileArrow} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}

// The doctor's own week: numbers + the last 14 days
export function DoctorOverview() {
  const { t } = useTranslation();
  const f = useFmt();
  const { reducedMotion } = useTheme();
  const q = useDoctorAppointmentStats();
  return (
    <QueryState query={q}>
      {(d) => {
        const rows = d.daily.map((x) => ({
          ...x,
          label: f.day(x.date),
          title: f.dayLong(x.date),
        }));
        const today = rows[rows.length - 1]?.date;
        return (
          <div className={styles.stackCol}>
            <div className={kit.kpis}>
              <KpiTile
                icon={<ScheduleOutlined />}
                label={t("dashboard.doctor.today")}
                value={f.n(d.today)}
              />
              <KpiTile
                icon={<CalendarOutlined />}
                label={t("dashboard.doctor.thisWeek")}
                value={f.n(d.thisWeek)}
                delta={{
                  percent: changePercent(d.thisWeek, d.weeklyAverage),
                  label: t("dashboard.doctor.vsAverage"),
                }}
              />
              <KpiTile
                icon={<FieldTimeOutlined />}
                label={t("dashboard.doctor.next7")}
                value={f.n(d.next7Days)}
              />
              <KpiTile
                icon={<StopOutlined />}
                label={t("dashboard.kpi.noShowRate")}
                value={f.pct(d.noShowRate)}
                hint={t("dashboard.doctor.last90")}
              />
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: -24 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} minTickGap={12} />
                <YAxis {...AXIS} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--color-hover)" }}
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                    if (!active || !r) return null;
                    return (
                      <ChartTooltip
                        title={r.title}
                        rows={[{ label: t("dashboard.kpi.visits"), value: f.n(r.count) }]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={!reducedMotion}
                >
                  {rows.map((r) => (
                    <Cell
                      key={r.date}
                      fill={
                        r.date === today
                          ? "var(--color-primary)"
                          : "color-mix(in oklab, var(--color-primary) 45%, var(--color-card))"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      }}
    </QueryState>
  );
}
