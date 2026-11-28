import { ArrowRightOutlined, HistoryOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { InfoCard } from "@components/detail-page";
import { patientPath } from "@router/paths";
import { usePatientTimeline } from "../hooks/useRecords";
import styles from "./Records.module.css";
import { VisitTimeline } from "./VisitTimeline";

const SHOWN = 5;

// Visit page side panel (DOC 9.1): the patient's last visits before this one
export function PreviousVisitsCard({
  patientId,
  encounterId,
}: {
  patientId: string;
  encounterId: string;
}) {
  const { t } = useTranslation();
  const timeline = usePatientTimeline(patientId);
  const others = (timeline.data ?? []).filter((v) => v.id !== encounterId);
  if (!timeline.data) return null;

  return (
    <InfoCard
      icon={<HistoryOutlined />}
      title={t("records.previous.title")}
      action={
        others.length > 0 && (
          <Link to={`${patientPath(patientId)}?tab=medical`} className={styles.more}>
            {t("records.previous.all")} <ArrowRightOutlined aria-hidden="true" />
          </Link>
        )
      }
    >
      {others.length === 0 ? (
        <p className={styles.muted}>{t("records.previous.none")}</p>
      ) : (
        <VisitTimeline visits={others.slice(0, SHOWN)} compact />
      )}
    </InfoCard>
  );
}
