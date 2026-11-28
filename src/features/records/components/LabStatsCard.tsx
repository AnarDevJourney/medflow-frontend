import { ArrowRightOutlined, ExperimentOutlined } from "@ant-design/icons";
import { Alert, Button, Skeleton } from "antd";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import styles from "@components/charts/StatsCard.module.css";
import { useMyStaffProfile } from "@features/staff/hooks/useStaff";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import dayjs from "@lib/dayjs";
import { useTheme } from "@lib/theme/useTheme";
import { PATHS } from "@router/paths";
import { useLabStats } from "../hooks/useRecords";

// "1 h 20 min" / "45 min"
function duration(t: TFunction, minutes: number | null) {
  if (minutes === null) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0
    ? t("records.lab.hoursMinutes", { h, m })
    : t("records.lab.minutes", { m });
}

// Nurse dashboard (DOC 9.2, lab.stats): open orders, today's results, how
// long a result takes and how many are abnormal; results per day (14 days).
// The nurse's own department.
export function LabStatsCard() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { reducedMotion } = useTheme();
  const profile = useMyStaffProfile();
  const departmentId = profile.data?.department?.id ?? undefined;
  const stats = useLabStats(departmentId, !profile.isLoading);
  const data = profile.isLoading ? undefined : stats.data;

  const tile = (label: string, value: string, sub?: string) => (
    <div className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      {sub && <span className={styles.statSub}>{sub}</span>}
    </div>
  );

  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.titleIcon} aria-hidden="true">
            <ExperimentOutlined />
          </span>
          {t("records.lab.title")}
          {profile.data?.department && ` · ${profile.data.department.name}`}
        </h2>
        <Link to={PATHS.labQueue} className={styles.more}>
          {t("records.lab.openQueue")} <ArrowRightOutlined aria-hidden="true" />
        </Link>
      </header>
      {stats.error ? (
        <Alert
          type="error"
          showIcon
          title={errorMessage(stats.error)}
          action={
            <Button size="small" onClick={() => void stats.refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      ) : !data ? (
        <Skeleton active paragraph={{ rows: 5 }} />
      ) : (
        <>
          <div className={styles.stats}>
            {tile(
              t("records.lab.open"),
              String(data.open.ordered + data.open.collected),
              t("records.lab.openSub", {
                ordered: data.open.ordered,
                collected: data.open.collected,
                urgent: data.open.urgent,
              }),
            )}
            {tile(t("records.lab.today"), String(data.completedToday))}
            {tile(
              t("records.lab.turnaround"),
              duration(t, data.avgTurnaroundMinutes),
              t("records.lab.last30", { count: data.completed30d }),
            )}
            {tile(
              t("records.lab.abnormal"),
              data.abnormalPercent === null ? "—" : `${data.abnormalPercent}%`,
              t("records.lab.last30short"),
            )}
          </div>
          <section className={styles.chart}>
            <h3 className={styles.subheading}>{t("records.lab.perDay")}</h3>
            <div aria-hidden="true">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart
                  data={data.daily}
                  margin={{ top: 8, right: 4, bottom: 0, left: -20 }}
                >
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => dayjs(d).format("DD.MM")}
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-border)" }}
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                    minTickGap={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--color-hover)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof data.daily)[number];
                      return (
                        <div className={styles.tooltip}>
                          <div className={styles.tooltipLabel}>
                            {dayjs(d.date).format("DD MMMM")}
                          </div>
                          <div>
                            {t("records.lab.tooltipDone", { count: d.completed })}
                          </div>
                          <div>
                            {t("records.lab.tooltipAbnormal", { count: d.abnormal })}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    fill="var(--color-primary)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                    isAnimationActive={!reducedMotion}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <table className="sr-only">
              <caption>{t("records.lab.perDay")}</caption>
              <tbody>
                {data.daily.map((d) => (
                  <tr key={d.date}>
                    <th scope="row">{d.date}</th>
                    <td>{d.completed}</td>
                    <td>{d.abnormal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </section>
  );
}
