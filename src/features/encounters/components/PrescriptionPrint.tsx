import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { Patient } from "@features/patients/services/patientsService";
import { ageOf } from "@features/patients/utils/patient";
import { formatDateTime, formatDay } from "@lib/dayjs";
import type { Encounter, Prescription } from "../services/encountersService";
import { itemName } from "../utils/medications";
import styles from "./PrescriptionPrint.module.css";

// The printable prescription (browser print, DOC 6.4 step 3). Rendered into
// <body> next to the app; print CSS hides everything else, the screen never
// shows it. Opens the print dialog once mounted, closes after printing.
export function PrescriptionPrint({
  encounter,
  patient,
  prescription,
  onDone,
}: {
  encounter: Encounter;
  patient: Patient | undefined;
  prescription: Prescription;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const done = () => onDone();
    window.addEventListener("afterprint", done);
    // let the portal paint first
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [onDone]);

  const p = "encounters.prescriptions.print";
  return createPortal(
    <div className={styles.root} data-print-root lang={i18n.language}>
      <header className={styles.header}>
        <div>
          <div className={styles.brand}>{t("app.name")}</div>
          <div className={styles.dept}>{encounter.departmentName}</div>
        </div>
        <div className={styles.headRight}>
          <div className={styles.title}>{t(`${p}.title`)}</div>
          <div className={styles.date}>{formatDateTime(prescription.createdAt)}</div>
        </div>
      </header>

      <dl className={styles.patient}>
        <div>
          <dt>{t(`${p}.patient`)}</dt>
          <dd>{encounter.patientName}</dd>
        </div>
        <div>
          <dt>{t(`${p}.mrn`)}</dt>
          <dd className={styles.num}>{encounter.patientMrn}</dd>
        </div>
        {patient && (
          <div>
            <dt>{t(`${p}.born`)}</dt>
            <dd className={styles.num}>
              {formatDay(patient.dateOfBirth)} (
              {t("patients.years", { count: ageOf(patient.dateOfBirth) })})
            </dd>
          </div>
        )}
      </dl>

      <ol className={styles.items}>
        {prescription.items.map((item) => {
          const local = itemName(item, i18n.language);
          return (
            <li key={item.id} className={styles.item}>
              <div className={styles.drug}>
                <strong>{item.medicationName}</strong>
                {local !== item.medicationName && (
                  <span className={styles.local}> ({local})</span>
                )}
                {item.form && (
                  <span className={styles.form}>
                    {" "}
                    — {t(`encounters.prescriptions.forms.${item.form}`)}
                  </span>
                )}
              </div>
              <div className={styles.how}>
                {[
                  item.dosage,
                  item.frequency,
                  t(`encounters.prescriptions.routes.${item.route}`),
                  t("encounters.prescriptions.days", { count: item.durationDays }),
                ].join(" · ")}
              </div>
              {item.instructions && (
                <div className={styles.instructions}>{item.instructions}</div>
              )}
            </li>
          );
        })}
      </ol>

      {prescription.notes && (
        <section className={styles.notes}>
          <div className={styles.label}>{t(`${p}.notes`)}</div>
          <p>{prescription.notes}</p>
        </section>
      )}

      <footer className={styles.footer}>
        <div>
          <div className={styles.label}>{t(`${p}.doctor`)}</div>
          <div className={styles.doctor}>{prescription.doctorName}</div>
        </div>
        <div className={styles.sign}>
          <div className={styles.signLine} />
          <div className={styles.label}>{t(`${p}.signature`)}</div>
        </div>
      </footer>
    </div>,
    document.body,
  );
}
