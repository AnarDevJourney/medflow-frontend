import {
  BellOutlined,
  CloseCircleOutlined,
  CloudDownloadOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  FileDoneOutlined,
  FieldTimeOutlined,
  LoginOutlined,
  SafetyOutlined,
  ScheduleOutlined,
  StopOutlined,
  SwapOutlined,
  UserDeleteOutlined,
  WarningFilled,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import styles from "./NotificationIcon.module.css";

const BY_TYPE: Record<string, ReactNode> = {
  SESSION_REVOKED: <SafetyOutlined />,
  APPOINTMENT_BOOKED: <ScheduleOutlined />,
  APPOINTMENT_RESCHEDULED: <FieldTimeOutlined />,
  APPOINTMENT_MOVED_AWAY: <SwapOutlined />,
  APPOINTMENT_CANCELLED: <StopOutlined />,
  APPOINTMENT_CHECKED_IN: <LoginOutlined />,
  APPOINTMENT_NO_SHOW: <UserDeleteOutlined />,
  LAB_ORDER_CREATED: <ExperimentOutlined />,
  LAB_RESULT_READY: <FileDoneOutlined />,
  INVOICE_CREATED: <FileTextOutlined />,
  EXPORT_READY: <CloudDownloadOutlined />,
  EXPORT_FAILED: <CloseCircleOutlined />,
};

// Round icon per notification type; urgent ones in the warning color
export function NotificationIcon({
  type,
  urgent,
  large,
}: {
  type: string;
  urgent: boolean;
  large?: boolean; // detail drawer header
}) {
  return (
    <span
      className={[styles.icon, urgent && styles.urgent, large && styles.large]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      {urgent ? <WarningFilled /> : (BY_TYPE[type] ?? <BellOutlined />)}
    </span>
  );
}
