import {
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  FieldTimeOutlined,
  LoadingOutlined,
  StopFilled,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import tags from "@components/ui/Tags.module.css";
import styles from "./Export.module.css";
import type { ExportStatus } from "../services/exportsService";

const LOOK: Record<ExportStatus, { icon: ReactNode; className?: string }> = {
  PENDING: { icon: <ClockCircleFilled />, className: tags.warning },
  PROCESSING: { icon: <LoadingOutlined />, className: styles.processing },
  READY: { icon: <CheckCircleFilled />, className: tags.success },
  FAILED: { icon: <CloseCircleFilled />, className: tags.danger },
  CANCELLED: { icon: <StopFilled />, className: tags.muted },
  EXPIRED: { icon: <FieldTimeOutlined />, className: tags.muted },
};

// Export status: icon + text + color (never color alone)
export function ExportStatusTag({ status }: { status: ExportStatus }) {
  const { t } = useTranslation();
  const { icon, className } = LOOK[status];
  return (
    <span className={`${tags.tag} ${className ?? ""}`}>
      <span aria-hidden="true">{icon}</span>
      {t(`exports.status.${status}`)}
    </span>
  );
}
