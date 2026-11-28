import {
  CheckCircleFilled,
  ClockCircleOutlined,
  ExperimentOutlined,
  StopOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { LabOrderStatus } from "../services/labService";
import styles from "./Lab.module.css";

const ICON: Record<LabOrderStatus, React.ReactNode> = {
  ORDERED: <ClockCircleOutlined />,
  SAMPLE_COLLECTED: <ExperimentOutlined />,
  COMPLETED: <CheckCircleFilled />,
  CANCELLED: <StopOutlined />,
};

// Where an order is in its lifecycle: icon + text, never color alone
export function LabStatusBadge({ status }: { status: LabOrderStatus }) {
  const { t } = useTranslation();
  return (
    <span className={styles.status} data-status={status}>
      <span aria-hidden="true">{ICON[status]}</span>
      {t(`lab.status.${status}`)}
    </span>
  );
}

export function UrgentTag() {
  const { t } = useTranslation();
  return (
    <span className={styles.urgent}>
      <ThunderboltFilled aria-hidden="true" />
      {t("lab.priority.URGENT")}
    </span>
  );
}

// Completed: outside the normal range or not
export function AbnormalTag({ abnormal }: { abnormal: boolean }) {
  const { t } = useTranslation();
  return (
    <span className={styles.abnormal} data-abnormal={abnormal || undefined}>
      {abnormal ? t("lab.abnormal") : t("lab.normal")}
    </span>
  );
}
