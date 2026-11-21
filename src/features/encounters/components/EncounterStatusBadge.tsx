import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import styles from "@components/ui/StatusBadge.module.css";
import type { EncounterStatus } from "../services/encountersService";

// Same colors as the appointment it belongs to: open = in progress,
// closed = completed
const COLOR: Record<EncounterStatus, string> = {
  OPEN: "var(--color-status-in-progress)",
  CLOSED: "var(--color-status-completed)",
};

export function EncounterStatusBadge({ status }: { status: EncounterStatus }) {
  const { t } = useTranslation();
  return (
    <span className={styles.badge} style={{ "--status": COLOR[status] } as CSSProperties}>
      <span className={styles.dot} aria-hidden="true" />
      {t(`encounters.status.${status}`)}
    </span>
  );
}
