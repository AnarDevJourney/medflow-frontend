import { StopOutlined } from "@ant-design/icons";
import { Alert, App, Input } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useLastDefined } from "@hooks/useLastDefined";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useInvoiceActions } from "../hooks/useInvoices";
import type { Invoice } from "../services/invoicesService";
import styles from "./Billing.module.css";

// Cancelling needs a reason (DOC 6.6 step 7); it stays on the invoice and
// in the history. Only drafts and unpaid issued invoices get here.
export function CancelInvoiceModal({
  invoice: selected,
  onClose,
}: {
  invoice: Invoice | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { cancel } = useInvoiceActions();
  const invoice = useLastDefined(selected);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tooShort = reason.trim().length < 3;

  const submit = () => {
    setSubmitted(true);
    if (!invoice || tooShort) return;
    setError(null);
    cancel.mutate(
      { id: invoice.id, reason: reason.trim() },
      {
        onSuccess: (saved) => {
          void message.success(
            t("invoices.cancelledToast", { number: saved.invoiceNumber }),
          );
          onClose();
        },
        onError: (e) => {
          const reasonCode = isApiError(e)
            ? (e.details as { reason?: unknown } | null)?.reason
            : undefined;
          const known =
            typeof reasonCode === "string" && t(`invoices.reasons.${reasonCode}`, "");
          setError(known || errorMessage(e));
        },
      },
    );
  };

  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      afterClose={() => {
        setReason("");
        setSubmitted(false);
        setError(null);
        cancel.reset();
      }}
      title={t("invoices.cancelTitle", { number: invoice?.invoiceNumber ?? "" })}
      description={t("invoices.cancelText")}
      icon={<StopOutlined />}
      tone="danger"
      size="md"
      // "Cancel" next to "Cancel invoice" would be ambiguous
      cancelText={t("common.close")}
      dirty={reason.trim().length > 0}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      primaryAction={{
        label: t("invoices.cancel"),
        danger: true,
        loading: cancel.isPending,
      }}
    >
      <Input.TextArea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        autoSize={{ minRows: 3, maxRows: 6 }}
        autoFocus
        status={submitted && tooShort ? "error" : undefined}
        placeholder={t("invoices.cancelPlaceholder")}
        aria-label={t("invoices.cancelReason")}
      />
      {submitted && tooShort && (
        <p className={styles.fieldError}>{t("invoices.cancelReasonRequired")}</p>
      )}
      {error && (
        <Alert type="error" showIcon title={error} className={styles.modalAlert} />
      )}
    </AppModal>
  );
}
