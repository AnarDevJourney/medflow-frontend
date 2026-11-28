import {
  BankOutlined,
  CreditCardOutlined,
  DollarOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Alert, App, Input, InputNumber, Segmented } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useLastDefined } from "@hooks/useLastDefined";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useInvoiceActions } from "../hooks/useInvoices";
import {
  PAYMENT_METHODS,
  type Invoice,
  type PaymentMethod,
} from "../services/invoicesService";
import { decimalSeparator, formatMoney } from "../utils/money";
import styles from "./Billing.module.css";

const ICON: Record<PaymentMethod, React.ReactNode> = {
  CASH: <WalletOutlined />,
  CARD: <CreditCardOutlined />,
  BANK_TRANSFER: <BankOutlined />,
};

// Taking money (DOC 9.1 "payment modal"): the whole balance by default, a
// smaller amount for a partial payment; the card slip / transfer number is
// optional. The server refuses more than is still owed.
export function PaymentModal({
  invoice: selected,
  onClose,
}: {
  invoice: Invoice | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { pay } = useInvoiceActions();
  const invoice = useLastDefined(selected);
  const id = useId();
  const balance = invoice ? Number(invoice.balance) : 0;
  const [amount, setAmount] = useState<number | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const value = amount ?? balance;
  const valid = value > 0 && Math.round(value * 100) <= Math.round(balance * 100);
  const money = (v: string | number) => formatMoney(v, i18n.language);

  const submit = () => {
    if (!invoice || !valid) return;
    setError(null);
    pay.mutate(
      {
        id: invoice.id,
        amount: Math.round(value * 100) / 100,
        method,
        reference: method === "CASH" ? null : reference.trim() || null,
      },
      {
        onSuccess: (saved) => {
          void message.success(
            saved.status === "PAID"
              ? t("invoices.payment.paidInFull", { number: saved.invoiceNumber })
              : t("invoices.payment.taken", {
                  amount: money(value),
                  balance: money(saved.balance),
                }),
          );
          onClose();
        },
        onError: (e) => {
          const details = isApiError(e)
            ? (e.details as { reason?: string; balance?: string } | null)
            : null;
          setError(
            details?.reason === "AMOUNT_EXCEEDS_BALANCE"
              ? t("invoices.payment.tooMuch", { balance: money(details.balance ?? "0") })
              : errorMessage(e),
          );
        },
      },
    );
  };

  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      afterClose={() => {
        setAmount(null);
        setMethod("CASH");
        setReference("");
        setError(null);
        pay.reset();
      }}
      title={t("invoices.payment.title", { number: invoice?.invoiceNumber ?? "" })}
      description={invoice ? `${invoice.patientName} · ${invoice.patientMrn}` : undefined}
      icon={<DollarOutlined />}
      tone="success"
      size="md"
      cancelText={t("common.close")}
      dirty={amount !== null || reference.trim().length > 0}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      primaryAction={{
        label: t("invoices.payment.submit", { amount: money(valid ? value : 0) }),
        loading: pay.isPending,
        disabled: !valid,
      }}
    >
      {invoice && (
        <div className={styles.payForm}>
          <div className={styles.payBalance}>
            <span>{t("invoices.fields.balance")}</span>
            <strong className={styles.num}>{money(invoice.balance)}</strong>
            {Number(invoice.paidAmount) > 0 && (
              <span className={styles.muted}>
                {t("invoices.payment.alreadyPaid", {
                  paid: money(invoice.paidAmount),
                  total: money(invoice.total),
                })}
              </span>
            )}
          </div>
          <label className={styles.payField} htmlFor={`${id}-amount`}>
            <span className={styles.payLabel}>{t("invoices.payment.amount")}</span>
            <InputNumber
              id={`${id}-amount`}
              value={value}
              min={0.01}
              max={balance}
              precision={2}
              step={1}
              autoFocus
              inputMode="decimal"
              suffix="₼"
              decimalSeparator={decimalSeparator(i18n.language)}
              status={valid ? undefined : "error"}
              onChange={(v) => setAmount(v)}
              className={styles.fullWidth}
            />
            {Math.round(value * 100) < Math.round(balance * 100) && valid && (
              <span className={styles.muted}>
                {t("invoices.payment.partial", { rest: money(balance - value) })}
              </span>
            )}
          </label>
          <div className={styles.payField}>
            <span className={styles.payLabel} id={`${id}-method`}>
              {t("invoices.payment.method")}
            </span>
            <Segmented<PaymentMethod>
              block
              aria-labelledby={`${id}-method`}
              value={method}
              onChange={setMethod}
              options={PAYMENT_METHODS.map((m) => ({
                value: m,
                label: (
                  <span className={styles.methodOption}>
                    {ICON[m]} {t(`invoices.methods.${m}`)}
                  </span>
                ),
              }))}
            />
          </div>
          {method !== "CASH" && (
            <label className={styles.payField} htmlFor={`${id}-ref`}>
              <span className={styles.payLabel}>
                {t(
                  method === "CARD"
                    ? "invoices.payment.slip"
                    : "invoices.payment.transfer",
                )}{" "}
                <span className={styles.muted}>{t("invoices.payment.optional")}</span>
              </span>
              <Input
                id={`${id}-ref`}
                value={reference}
                maxLength={100}
                onChange={(e) => setReference(e.target.value)}
                placeholder={method === "CARD" ? "POS 004512" : "TRF 120934"}
              />
            </label>
          )}
          {error && <Alert type="error" showIcon title={error} />}
        </div>
      )}
    </AppModal>
  );
}
