import { RightOutlined } from "@ant-design/icons";
import { Alert, Button, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EmptyState } from "@components/ui/EmptyState";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDate } from "@lib/dayjs";
import { PATHS } from "@router/paths";
import { useInvoices } from "../hooks/useInvoices";
import { formatMoney } from "../utils/money";
import styles from "./Billing.module.css";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";

// Patient page "Invoices" tab (invoices.read): every invoice of the
// patient, newest first, with what is still owed; a row opens it
export function PatientInvoicesTab({ patientId }: { patientId: string }) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const invoices = useInvoices({ page: 1, limit: 100, patientId });
  const list = invoices.data?.items ?? [];
  const owed = list
    .filter((i) => i.status === "ISSUED" || i.status === "PARTIALLY_PAID")
    .reduce((sum, i) => sum + Number(i.balance), 0);

  if (invoices.error) {
    return (
      <Alert
        type="error"
        showIcon
        title={errorMessage(invoices.error)}
        action={
          <Button size="small" onClick={() => void invoices.refetch()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }
  if (!invoices.data) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (list.length === 0) {
    return (
      <EmptyState
        title={t("invoices.patientTab.emptyTitle")}
        description={t("invoices.patientTab.emptyText")}
      />
    );
  }

  return (
    <section className={styles.patientInvoices}>
      {owed > 0 && (
        <p className={styles.owed}>
          {t("invoices.patientTab.owed", { amount: formatMoney(owed, i18n.language) })}
        </p>
      )}
      <ul className={styles.patientInvoiceList}>
        {list.map((inv) => (
          <li key={inv.id}>
            <Link
              to={`${PATHS.invoices}?open=${inv.id}`}
              className={styles.patientInvoiceRow}
            >
              <span className={styles.invoiceNumberCell}>{inv.invoiceNumber}</span>
              <span className={styles.muted}>
                {formatDate(inv.createdAt)} · {inv.departmentName} · {inv.doctorName}
              </span>
              <InvoiceStatusBadge status={inv.status} overdue={inv.isOverdue} />
              <span className={styles.price}>
                {formatMoney(inv.total, i18n.language)}
              </span>
              <RightOutlined className={styles.muted} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
