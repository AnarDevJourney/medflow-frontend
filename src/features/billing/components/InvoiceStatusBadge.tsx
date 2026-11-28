import {
  CheckCircleFilled,
  ClockCircleOutlined,
  EditOutlined,
  PieChartOutlined,
  StopOutlined,
  WarningFilled,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "../services/invoicesService";
import styles from "./Billing.module.css";

const ICON: Record<InvoiceStatus, React.ReactNode> = {
  DRAFT: <EditOutlined />,
  ISSUED: <ClockCircleOutlined />,
  PARTIALLY_PAID: <PieChartOutlined />,
  PAID: <CheckCircleFilled />,
  CANCELLED: <StopOutlined />,
};

// Status with an icon + text (never color alone); overdue is its own tag
export function InvoiceStatusBadge({
  status,
  overdue,
}: {
  status: InvoiceStatus;
  overdue?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className={styles.badges}>
      <span className={styles.invoiceStatus} data-status={status}>
        <span aria-hidden="true">{ICON[status]}</span>
        {t(`invoices.status.${status}`)}
      </span>
      {overdue && (
        <span className={styles.overdue}>
          <WarningFilled aria-hidden="true" />
          {t("invoices.overdue")}
        </span>
      )}
    </span>
  );
}
