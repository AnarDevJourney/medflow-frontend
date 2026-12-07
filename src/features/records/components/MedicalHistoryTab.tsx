import {
  AimOutlined,
  ContainerOutlined,
  ExperimentOutlined,
  HeartOutlined,
  HistoryOutlined,
} from "@ant-design/icons";
import { Alert, Button, Skeleton } from "antd";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import {
  useActiveMedications,
  usePatientBodyMap,
  usePatientLabResults,
  usePatientTimeline,
  usePatientVitals,
} from "../hooks/useRecords";
import { ActiveMedications } from "./ActiveMedications";
import { BodyMapHistory } from "./BodyMapHistory";
import { LabTrends } from "./LabTrends";
import styles from "./Records.module.css";
import { VisitTimeline } from "./VisitTimeline";
import { VitalsTrends } from "./VitalsTrends";

// One section: skeleton while loading, an error with retry, else content
function Section<T>({
  query,
  rows = 3,
  children,
}: {
  query: UseQueryResult<T>;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  if (query.error) {
    return (
      <Alert
        type="error"
        showIcon
        title={errorMessage(query.error)}
        action={
          <Button size="small" onClick={() => void query.refetch()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }
  if (query.data === undefined) return <Skeleton active paragraph={{ rows }} />;
  return <>{children(query.data)}</>;
}

// Patient page, "Medical history" tab (DOC 9.1; records.read): what the
// patient takes now, every visit, vital-sign trends and lab results
export function MedicalHistoryTab({ patientId }: { patientId: string }) {
  const { t } = useTranslation();
  const timeline = usePatientTimeline(patientId);
  const vitals = usePatientVitals(patientId);
  const labs = usePatientLabResults(patientId);
  const meds = useActiveMedications(patientId);
  const bodyMap = usePatientBodyMap(patientId);

  return (
    <div className={styles.tab}>
      <div className={styles.tabTop}>
        <InfoCard
          icon={<HistoryOutlined />}
          title={
            <>
              {t("records.timeline.title")}
              {timeline.data && timeline.data.length > 0 && (
                <span className={styles.count}>{timeline.data.length}</span>
              )}
            </>
          }
        >
          <Section query={timeline} rows={5}>
            {(list) =>
              list.length === 0 ? (
                <p className={styles.muted}>{t("records.timeline.none")}</p>
              ) : (
                <VisitTimeline visits={list} />
              )
            }
          </Section>
        </InfoCard>
        <InfoCard icon={<ContainerOutlined />} title={t("records.medications.title")}>
          <Section query={meds}>{(list) => <ActiveMedications items={list} />}</Section>
        </InfoCard>
      </div>
      <InfoCard
        icon={<AimOutlined />}
        title={
          <>
            {t("bodyMap.historyTitle")}
            {bodyMap.data && bodyMap.data.length > 0 && (
              <span className={styles.count}>{bodyMap.data.length}</span>
            )}
          </>
        }
      >
        <Section query={bodyMap} rows={4}>
          {(groups) => <BodyMapHistory groups={groups} />}
        </Section>
      </InfoCard>
      <InfoCard icon={<HeartOutlined />} title={t("records.vitals.title")}>
        <Section query={vitals} rows={4}>
          {(list) => <VitalsTrends points={list} />}
        </Section>
      </InfoCard>
      <InfoCard icon={<ExperimentOutlined />} title={t("records.labs.title")}>
        <Section query={labs} rows={4}>
          {(list) => <LabTrends orders={list} />}
        </Section>
      </InfoCard>
    </div>
  );
}
