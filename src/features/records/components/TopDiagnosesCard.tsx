import { SolutionOutlined } from "@ant-design/icons";
import { Alert, Button, Segmented, Skeleton } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShareBars } from "@components/charts/ShareBars";
import styles from "@components/charts/StatsCard.module.css";
import { EmptyState } from "@components/ui/EmptyState";
import { icdName } from "@features/encounters/utils/icd10";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import dayjs, { CLINIC_TZ } from "@lib/dayjs";
import { useTopDiagnoses } from "../hooks/useRecords";

const PERIODS = [30, 90, 365] as const;

// Admin dashboard (DOC 9.2): the 10 most frequent diagnoses of the period
// — counts only, no patients
export function TopDiagnosesCard() {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const to = dayjs().tz(CLINIC_TZ).format("YYYY-MM-DD");
  const from = dayjs()
    .tz(CLINIC_TZ)
    .subtract(days - 1, "day")
    .format("YYYY-MM-DD");
  const stats = useTopDiagnoses(from, to);
  const data = stats.data;

  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.titleIcon} aria-hidden="true">
            <SolutionOutlined />
          </span>
          {t("records.top.title")}
        </h2>
        <Segmented
          size="small"
          value={days}
          onChange={setDays}
          options={PERIODS.map((d) => ({
            value: d,
            label: t(`records.top.period.${d}`),
          }))}
        />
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
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : data.items.length === 0 ? (
        <EmptyState
          compact
          icon={<SolutionOutlined />}
          title={t("records.top.emptyTitle")}
          description={t("records.top.emptyText")}
        />
      ) : (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>{t("records.top.visits")}</span>
              <span className={styles.statValue}>
                {data.totalVisits.toLocaleString()}
              </span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>{t("records.top.diagnoses")}</span>
              <span className={styles.statValue}>
                {data.totalDiagnoses.toLocaleString()}
              </span>
            </div>
          </div>
          <ShareBars
            title={t("records.top.listTitle")}
            showShare={false}
            rows={data.items.map((d) => ({
              key: d.code,
              label: (
                <>
                  <strong>{d.code}</strong> {icdName(d, i18n.language)}
                </>
              ),
              count: d.count,
            }))}
          />
        </>
      )}
    </section>
  );
}
