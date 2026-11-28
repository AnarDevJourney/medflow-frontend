import { useTranslation } from "react-i18next";
import { medicationName } from "@features/encounters/utils/medications";
import dayjs, { formatDate } from "@lib/dayjs";
import type { ActiveMedication } from "../services/recordsService";
import styles from "./Records.module.css";

// What the patient is taking now (prescriptions not cancelled whose days
// have not run out), the one ending soonest marked
export function ActiveMedications({ items }: { items: ActiveMedication[] }) {
  const { t, i18n } = useTranslation();
  if (items.length === 0) {
    return <p className={styles.muted}>{t("records.medications.none")}</p>;
  }
  return (
    <ul className={styles.meds}>
      {items.map((m) => {
        const name = medicationName(
          {
            name: m.medicationName,
            nameAz: m.medicationNameAz,
            nameRu: m.medicationNameRu,
          },
          i18n.language,
        );
        const daysLeft = Math.max(
          0,
          Math.ceil(dayjs(m.endsAt).diff(dayjs(), "day", true)),
        );
        return (
          <li key={m.itemId} className={styles.med}>
            <div className={styles.medHead}>
              <span className={styles.medName}>{name}</span>
              {m.form && (
                <span className={styles.chip}>
                  {t(`encounters.prescriptions.forms.${m.form}`)}
                </span>
              )}
              <span className={styles.medLeft} data-soon={daysLeft <= 3 || undefined}>
                {t("records.medications.daysLeft", { count: daysLeft })}
              </span>
            </div>
            <div className={styles.medHow}>
              {m.dosage} · {m.frequency}
              {m.instructions ? ` · ${m.instructions}` : ""}
            </div>
            <div className={styles.medMeta}>
              {t("records.medications.since", {
                date: formatDate(m.startedAt),
                end: formatDate(m.endsAt),
                doctor: m.doctorName,
              })}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
