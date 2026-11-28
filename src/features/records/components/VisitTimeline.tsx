import {
  ContainerOutlined,
  ExperimentOutlined,
  RightOutlined,
  WarningFilled,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { EncounterStatusBadge } from "@features/encounters/components/EncounterStatusBadge";
import { icdName } from "@features/encounters/utils/icd10";
import { toClinicTime } from "@lib/dayjs";
import { encounterPath } from "@router/paths";
import type { TimelineEntry } from "../services/recordsService";
import styles from "./Records.module.css";

// The patient's visits, newest first: when, the primary diagnosis, who,
// and what came out of it. A row opens the visit.
export function VisitTimeline({
  visits,
  excludeId,
  compact,
}: {
  visits: TimelineEntry[];
  // the visit being viewed (side panel of a visit)
  excludeId?: string;
  compact?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  const list = visits.filter((v) => v.id !== excludeId);

  return (
    <ol className={styles.timeline} data-compact={compact || undefined}>
      {list.map((v) => {
        const dx = v.primaryDiagnosis;
        const dxName = dx
          ? dx.titleEn && dx.description === dx.titleEn
            ? icdName(
                { titleEn: dx.titleEn, titleAz: dx.titleAz, titleRu: dx.titleRu },
                i18n.language,
              )
            : dx.description
          : null;
        const when = toClinicTime(v.startedAt);
        return (
          <li key={v.id} className={styles.visit}>
            <Link to={encounterPath(v.id)} state={{ from }} className={styles.visitLink}>
              <span className={styles.visitDate}>
                <span className={styles.visitDay}>{when.format("DD MMM YYYY")}</span>
                {!compact && (
                  <span className={styles.visitTime}>{when.format("HH:mm")}</span>
                )}
              </span>
              <span className={styles.visitBody}>
                <span className={styles.visitDx}>
                  {dx?.icd10Code && <span className={styles.code}>{dx.icd10Code}</span>}
                  <span className={dx ? styles.visitDxName : styles.muted}>
                    {dxName ?? t("records.timeline.noDiagnosis")}
                  </span>
                  {v.status === "OPEN" && <EncounterStatusBadge status={v.status} />}
                </span>
                {!compact && v.chiefComplaint && (
                  <span className={styles.visitComplaint}>{v.chiefComplaint}</span>
                )}
                <span className={styles.visitMeta}>
                  <span>{v.doctorName}</span>
                  {!compact && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{v.departmentName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t(`appointments.types.${v.appointmentType}`)}</span>
                    </>
                  )}
                </span>
                {!compact &&
                  (v.prescriptionCount > 0 ||
                    v.labOrderCount > 0 ||
                    v.diagnosisCount > 1) && (
                    <span className={styles.visitChips}>
                      {v.diagnosisCount > 1 && (
                        <span className={styles.chip}>
                          {t("records.timeline.diagnoses", { count: v.diagnosisCount })}
                        </span>
                      )}
                      {v.prescriptionCount > 0 && (
                        <span className={styles.chip}>
                          <ContainerOutlined aria-hidden="true" />
                          {t("records.timeline.prescriptions", {
                            count: v.prescriptionCount,
                          })}
                        </span>
                      )}
                      {v.labOrderCount > 0 && (
                        <span className={styles.chip}>
                          <ExperimentOutlined aria-hidden="true" />
                          {t("records.timeline.labs", { count: v.labOrderCount })}
                        </span>
                      )}
                      {v.abnormalLabCount > 0 && (
                        <span className={styles.chipDanger}>
                          <WarningFilled aria-hidden="true" />
                          {t("records.timeline.abnormal", { count: v.abnormalLabCount })}
                        </span>
                      )}
                    </span>
                  )}
              </span>
              <RightOutlined className={styles.visitArrow} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
