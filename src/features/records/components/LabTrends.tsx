import { ArrowDownOutlined, ArrowUpOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Line, LineChart, ReferenceArea, ResponsiveContainer, YAxis } from "recharts";
import { AttachedFile } from "@features/files";
import { LabStatusBadge } from "@features/lab/components/LabBadges";
import type { LabOrder, LabResult } from "@features/lab/services/labService";
import { orderTestName, parameterName, rangeText } from "@features/lab/utils";
import { formatDate } from "@lib/dayjs";
import { useTheme } from "@lib/theme/useTheme";
import styles from "./Records.module.css";

interface Measure {
  code: string;
  latest: LabResult & { at: string };
  history: (LabResult & { at: string })[]; // oldest first
}

// Lab results over time: per parameter the latest value (flagged), the
// change since the one before, a sparkline against the normal range and
// every value in the tooltip-free table under it. Text reports and orders
// still waiting are listed below.
export function LabTrends({ orders }: { orders: LabOrder[] }) {
  const { t, i18n } = useTranslation();
  const { reducedMotion } = useTheme();
  const done = orders.filter((o) => o.status === "COMPLETED");
  const waiting = orders.filter((o) => o.status !== "COMPLETED");
  const reports = done.filter((o) => o.results.length === 0 && o.resultSummary);
  // analyser printouts (PDF / image) attached by the lab
  const files = done.filter((o) => o.resultFileId);

  // the same parameter (HGB in CBC and in HGB) is one measure
  const byCode = new Map<string, (LabResult & { at: string })[]>();
  for (const o of [...done].reverse()) {
    for (const r of o.results) {
      const list = byCode.get(r.parameterCode) ?? [];
      list.push({ ...r, at: o.completedAt ?? o.createdAt });
      byCode.set(r.parameterCode, list);
    }
  }
  const measures: Measure[] = [...byCode.entries()]
    .map(([code, history]) => ({ code, history, latest: history[history.length - 1] }))
    .sort(
      (a, b) =>
        Number(Boolean(b.latest.flag)) - Number(Boolean(a.latest.flag)) ||
        parameterName(a.latest, i18n.language).localeCompare(
          parameterName(b.latest, i18n.language),
        ),
    );

  if (orders.length === 0) {
    return <p className={styles.muted}>{t("records.labs.none")}</p>;
  }

  return (
    <div className={styles.labs}>
      {measures.length > 0 && (
        <table className={styles.labTable}>
          <thead>
            <tr>
              <th scope="col">{t("lab.result.parameter")}</th>
              <th scope="col" className={styles.num}>
                {t("records.labs.latest")}
              </th>
              <th scope="col" className={styles.num}>
                {t("records.labs.change")}
              </th>
              <th scope="col">{t("records.labs.trend")}</th>
              <th scope="col" className={styles.num}>
                {t("lab.result.range")}
              </th>
            </tr>
          </thead>
          <tbody>
            {measures.map(({ code, latest, history }) => {
              const prev = history.length > 1 ? history[history.length - 2] : null;
              const delta = prev ? latest.value - prev.value : null;
              const name = parameterName(latest, i18n.language);
              return (
                <tr key={code} data-flag={latest.flag ?? undefined}>
                  <th scope="row">
                    <span className={styles.labName}>{name}</span>
                    {name.toUpperCase() !== code && (
                      <span className={styles.labCode}>{code}</span>
                    )}
                    <span className={styles.labWhen}>
                      {formatDate(latest.at)}
                      {history.length > 1 &&
                        ` · ${t("records.labs.measured", { count: history.length })}`}
                    </span>
                  </th>
                  <td className={styles.num}>
                    <span className={styles.labValue}>
                      {latest.flag === "HIGH" && <ArrowUpOutlined aria-hidden="true" />}
                      {latest.flag === "LOW" && <ArrowDownOutlined aria-hidden="true" />}
                      {latest.value.toFixed(latest.decimals)}
                    </span>{" "}
                    <span className={styles.labUnit}>{latest.unit}</span>
                    {latest.flag && (
                      <span className="sr-only"> {t(`lab.flag.${latest.flag}`)}</span>
                    )}
                  </td>
                  <td className={`${styles.num} ${styles.labDelta}`}>
                    {delta === null
                      ? "—"
                      : `${delta > 0 ? "+" : delta < 0 ? "−" : "±"}${Math.abs(delta).toFixed(latest.decimals)}`}
                  </td>
                  <td className={styles.sparkCell}>
                    {history.length > 1 ? (
                      <div
                        aria-hidden="true"
                        title={history
                          .map((h) => h.value.toFixed(h.decimals))
                          .join(" → ")}
                      >
                        <ResponsiveContainer width="100%" height={32}>
                          <LineChart
                            data={history}
                            margin={{ top: 4, right: 4, bottom: 4, left: 4 }}
                          >
                            <YAxis hide domain={["auto", "auto"]} />
                            {(latest.refLow !== null || latest.refHigh !== null) && (
                              <ReferenceArea
                                y1={latest.refLow ?? undefined}
                                y2={latest.refHigh ?? undefined}
                                fill="var(--color-success)"
                                fillOpacity={0.1}
                                stroke="none"
                                ifOverflow="extendDomain"
                              />
                            )}
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke="var(--trend-1)"
                              strokeWidth={2}
                              dot={{ r: 2.5, fill: "var(--trend-1)", strokeWidth: 0 }}
                              isAnimationActive={!reducedMotion}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <span className={styles.muted}>{t("records.labs.once")}</span>
                    )}
                  </td>
                  <td className={`${styles.num} ${styles.labUnit}`}>
                    {rangeText(latest.refLow, latest.refHigh, latest.decimals)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {reports.length > 0 && (
        <ul className={styles.reports}>
          {reports.map((o) => (
            <li key={o.id}>
              <span className={styles.reportHead}>
                {orderTestName(o, i18n.language)} ·{" "}
                {formatDate(o.completedAt ?? o.createdAt)}
              </span>
              <span>{o.resultSummary}</span>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className={styles.labFiles}>
          <span className={styles.subheading}>{t("lab.report.listTitle")}</span>
          <ul>
            {files.map((o) => (
              <li key={o.id}>
                <span className={styles.reportHead}>
                  {orderTestName(o, i18n.language)} ·{" "}
                  {formatDate(o.completedAt ?? o.createdAt)}
                </span>
                <AttachedFile fileId={o.resultFileId!} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {waiting.length > 0 && (
        <div className={styles.waiting}>
          <span className={styles.subheading}>{t("records.labs.waiting")}</span>
          <ul>
            {waiting.map((o) => (
              <li key={o.id}>
                {orderTestName(o, i18n.language)} <LabStatusBadge status={o.status} />{" "}
                <span className={styles.muted}>{formatDate(o.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
