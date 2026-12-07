import type { ReactNode } from "react";
import styles from "./DetailPage.module.css";

// A titled card on a detail page (staff, patient). `hint` = a help hint after
// the title (<HelpHint />), `tour` = target name for the guided tours.
export function InfoCard({
  icon,
  title,
  hint,
  action,
  tour,
  children,
}: {
  icon: ReactNode;
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  tour?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.card} data-tour={tour}>
      <header className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>
          <span className={styles.cardIcon} aria-hidden="true">
            {icon}
          </span>
          {title}
          {hint}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
