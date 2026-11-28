import { ArrowRightOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { NAV_ITEMS } from "@components/layout/navigation";
import { RoleTag } from "@components/ui/RoleTag";
import { AppointmentStatsCard } from "@features/appointments/components/stats/AppointmentStatsCard";
import { DoctorStatsCard } from "@features/appointments/components/stats/DoctorStatsCard";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { RevenueCard } from "@features/billing/components/RevenueCard";
import { PatientStatsCard } from "@features/patients/components/stats/PatientStatsCard";
import { LabStatsCard } from "@features/records/components/LabStatsCard";
import { TopDiagnosesCard } from "@features/records/components/TopDiagnosesCard";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { toClinicTime } from "@lib/dayjs";
import styles from "./DashboardPage.module.css";

// Clinic time of day → greeting
const greetingKey = (hour: number) =>
  hour < 5 ? "evening" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

// Role-shaped home page (DOC 9.2). The role widgets arrive with their
// backend phases: appointments (overview / own) and patients so far;
// revenue, lab orders … follow. Plus a welcome and quick access.
export function DashboardPage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const can = useCan();
  if (!user) return null;

  const now = toClinicTime(new Date());
  const pages = NAV_ITEMS.filter(
    (item) => item.key !== "dashboard" && can(item.permission),
  );

  return (
    <div className={styles.page}>
      <section className={styles.welcome}>
        <div>
          <p className={styles.date}>{now.format("dddd, D MMMM YYYY")}</p>
          <h1 className={styles.greeting}>
            {t(`dashboard.greeting.${greetingKey(now.hour())}`, { name: user.firstName })}
          </h1>
          <p className={styles.lead}>{t("dashboard.lead")}</p>
        </div>
        <RoleTag role={user.role} />
      </section>

      {can("appointments.stats_own") && <DoctorStatsCard />}
      {can("appointments.stats") && <AppointmentStatsCard />}
      {can("patients.stats") && <PatientStatsCard />}
      {can("billing.stats") && <RevenueCard />}
      {can("records.stats") && <TopDiagnosesCard />}
      {can("lab.stats") && <LabStatsCard />}

      <section>
        <h2 className={styles.heading}>{t("dashboard.quickAccess")}</h2>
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
      </section>
    </div>
  );
}
