import { ArrowRightOutlined, DollarOutlined } from "@ant-design/icons";
import { Alert, Button, Skeleton } from "antd";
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
import { ShareBars } from "@components/charts/ShareBars";
import styles from "@components/charts/StatsCard.module.css";
import local from "./Billing.module.css";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import dayjs from "@lib/dayjs";
import { useTheme } from "@lib/theme/useTheme";
import { PATHS } from "@router/paths";
import { useRevenue } from "../hooks/useInvoices";
import { PAYMENT_METHODS } from "../services/invoicesService";
import { formatMoney, serviceName } from "../utils/money";

// Admin / accountant dashboard (DOC 9.2, billing.stats): this month's
// takings vs last month, what is still owed (and overdue), drafts waiting;
// takings per month (12), by payment method, the services billed most
export function RevenueCard() {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const { reducedMotion } = useTheme();
  const revenue = useRevenue();
  const data = revenue.data;
  const money = (v: string | number) => formatMoney(v, i18n.language);

  const tile = (label: string, value: string, sub?: string, alert?: boolean) => (
    <div className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span
        className={alert ? `${styles.statValue} ${local.statAlert}` : styles.statValue}
      >
        {value}
      </span>
      {sub && <span className={styles.statSub}>{sub}</span>}
    </div>
  );

  const change = data ? Number(data.collected) - Number(data.collectedPrevious) : 0;
  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.titleIcon} aria-hidden="true">
            <DollarOutlined />
          </span>
          {t("revenue.title")}
        </h2>
        <Link to={PATHS.invoices} className={styles.more}>
          {t("revenue.openInvoices")} <ArrowRightOutlined aria-hidden="true" />
        </Link>
      </header>
      {revenue.error ? (
        <Alert
          type="error"
          showIcon
          title={errorMessage(revenue.error)}
          action={
            <Button size="small" onClick={() => void revenue.refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      ) : !data ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : (
        <>
          <div className={styles.stats}>
            {tile(
              t("revenue.collected"),
              money(data.collected),
              change === 0
                ? t("revenue.sameAsBefore")
                : t(change > 0 ? "revenue.moreThanBefore" : "revenue.lessThanBefore", {
                    amount: money(Math.abs(change)),
                  }),
            )}
            {tile(
              t("revenue.outstanding"),
              money(data.outstanding.amount),
              t("revenue.invoices", { count: data.outstanding.count }),
            )}
            {tile(
              t("revenue.overdue"),
              money(data.overdue.amount),
              t("revenue.invoices", { count: data.overdue.count }),
              data.overdue.count > 0,
            )}
            {tile(
              t("revenue.drafts"),
              String(data.drafts.count),
              money(data.drafts.amount),
            )}
          </div>
          <div className={styles.body}>
            <section className={styles.chart}>
              <h3 className={styles.subheading}>{t("revenue.perMonth")}</h3>
              <div aria-hidden="true">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={data.monthly.map((m) => ({ ...m, value: Number(m.amount) }))}
                    margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid vertical={false} stroke="var(--color-border)" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={(m: string) => dayjs(`${m}-01`).format("MMM")}
                      tickLine={false}
                      axisLine={{ stroke: "var(--color-border)" }}
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                      interval={0}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                      width={56}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--color-hover)" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const m = payload[0].payload as { month: string; amount: string };
                        return (
                          <div className={styles.tooltip}>
                            <div className={styles.tooltipLabel}>
                              {dayjs(`${m.month}-01`).format("MMMM YYYY")}
                            </div>
                            <strong>{money(m.amount)}</strong>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="value"
                      fill="var(--color-primary)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                      isAnimationActive={!reducedMotion}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>{t("revenue.perMonth")}</caption>
                <tbody>
                  {data.monthly.map((m) => (
                    <tr key={m.month}>
                      <th scope="row">{m.month}</th>
                      <td>{money(m.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className={styles.side}>
              <ShareBars
                title={t("revenue.byMethod")}
                formatValue={money}
                rows={PAYMENT_METHODS.map((m) => ({
                  key: m,
                  label: t(`invoices.methods.${m}`),
                  count: Number(data.byMethod[m]),
                }))}
              />
              {data.topServices.length > 0 && (
                <ShareBars
                  title={t("revenue.topServices")}
                  showShare={false}
                  formatValue={money}
                  rows={data.topServices.slice(0, 5).map((s) => ({
                    key: s.code,
                    label: serviceName(s, i18n.language),
                    count: Number(s.amount),
                  }))}
                />
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
