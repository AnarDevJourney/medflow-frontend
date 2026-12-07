import {
  BankOutlined,
  CloseOutlined,
  CreditCardOutlined,
  DollarOutlined,
  PlusOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Input, InputNumber, Segmented, Select, Switch } from "antd";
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
  type PaymentBody,
  type PaymentMethod,
} from "../services/invoicesService";
import { decimalSeparator, formatMoney } from "../utils/money";
import styles from "./Billing.module.css";
import { HelpHint } from "@features/help";

const ICON: Record<PaymentMethod, React.ReactNode> = {
  CASH: <WalletOutlined />,
  CARD: <CreditCardOutlined />,
  BANK_TRANSFER: <BankOutlined />,
};

// One method's share of a split payment. The last part is "auto" until it
// is typed in: it shows what is left of the balance after the others.
interface Part {
  key: number;
  method: PaymentMethod;
  amount: number | null;
  reference: string;
  auto: boolean;
}

const toCents = (v: number) => Math.round(v * 100);
const firstParts = (): Part[] => [
  { key: 1, method: "CASH", amount: null, reference: "", auto: false },
  { key: 2, method: "CARD", amount: null, reference: "", auto: true },
];

// Taking money (DOC 9.1 "payment modal"): the whole balance by default, a
// smaller amount for a partial payment; the card slip / transfer number is
// optional. A split payment (part card, part cash) is one request with a
// part per method. The server refuses more than is still owed.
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
  const [split, setSplit] = useState(false);
  const [parts, setParts] = useState<Part[]>(firstParts);
  const [error, setError] = useState<string | null>(null);
  const money = (v: string | number) => formatMoney(v, i18n.language);

  // split: every part's amount in cents (the auto part takes the rest)
  const typedCents = (except: number) =>
    parts.reduce(
      (sum, p) => (p.key === except || p.auto ? sum : sum + toCents(p.amount ?? 0)),
      0,
    );
  const partCents = (p: Part) =>
    p.auto ? Math.max(0, toCents(balance) - typedCents(p.key)) : toCents(p.amount ?? 0);
  const splitCents = parts.reduce((sum, p) => sum + partCents(p), 0);
  const zeroPart = parts.some((p) => partCents(p) <= 0);

  const value = split ? splitCents / 100 : (amount ?? balance);
  const overCents = toCents(value) - toCents(balance);
  const valid = value > 0 && overCents <= 0 && !(split && zeroPart);

  const updatePart = (key: number, change: Partial<Part>) =>
    setParts((all) => all.map((p) => (p.key === key ? { ...p, ...change } : p)));

  const addPart = () =>
    setParts((all) => {
      const used = new Set(all.map((p) => p.method));
      const free = PAYMENT_METHODS.find((m) => !used.has(m));
      if (!free) return all;
      // the old auto part keeps the amount it showed
      const frozen = all.map((p) =>
        p.auto ? { ...p, auto: false, amount: partCents(p) / 100 } : p,
      );
      return [
        ...frozen,
        {
          key: Math.max(...all.map((p) => p.key)) + 1,
          method: free,
          amount: null,
          reference: "",
          auto: true,
        },
      ];
    });

  const removePart = (key: number) =>
    setParts((all) => {
      const rest = all.filter((p) => p.key !== key);
      // nothing left fills the balance by itself → the last one does
      if (!rest.some((p) => p.auto))
        rest[rest.length - 1] = { ...rest[rest.length - 1], auto: true };
      return rest;
    });

  const body = (): PaymentBody =>
    split
      ? {
          parts: parts.map((p) => ({
            amount: partCents(p) / 100,
            method: p.method,
            reference: p.method === "CASH" ? null : p.reference.trim() || null,
          })),
        }
      : {
          amount: toCents(value) / 100,
          method,
          reference: method === "CASH" ? null : reference.trim() || null,
        };

  const submit = () => {
    if (!invoice || !valid) return;
    setError(null);
    pay.mutate(
      { id: invoice.id, body: body() },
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

  const referenceInput = (
    m: PaymentMethod,
    current: string,
    onChange: (v: string) => void,
    inputId?: string,
  ) => (
    <Input
      id={inputId}
      value={current}
      maxLength={100}
      onChange={(e) => onChange(e.target.value)}
      placeholder={
        inputId
          ? m === "CARD"
            ? "POS 004512"
            : "TRF 120934"
          : t(
              m === "CARD"
                ? "invoices.payment.refPlaceholderCard"
                : "invoices.payment.refPlaceholderTransfer",
            )
      }
    />
  );

  const methodLabel = (m: PaymentMethod) => (
    <span className={styles.methodOption}>
      {ICON[m]} {t(`invoices.methods.${m}`)}
    </span>
  );

  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      afterClose={() => {
        setAmount(null);
        setMethod("CASH");
        setReference("");
        setSplit(false);
        setParts(firstParts());
        setError(null);
        pay.reset();
      }}
      title={t("invoices.payment.title", { number: invoice?.invoiceNumber ?? "" })}
      description={invoice ? `${invoice.patientName} · ${invoice.patientMrn}` : undefined}
      icon={<DollarOutlined />}
      tone="success"
      size="md"
      cancelText={t("common.close")}
      dirty={
        split
          ? parts.some((p) => p.amount !== null || p.reference.trim().length > 0)
          : amount !== null || reference.trim().length > 0
      }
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

          <label className={styles.splitToggle} htmlFor={`${id}-split`}>
            <span className={styles.splitToggleText}>
              <span className={styles.payLabel}>
                {t("invoices.payment.split")}
                <HelpHint id="splitPayment" />
              </span>
              <span className={styles.muted}>{t("invoices.payment.splitHint")}</span>
            </span>
            <Switch id={`${id}-split`} checked={split} onChange={setSplit} />
          </label>

          {!split && (
            <>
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
                {overCents < 0 && valid && (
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
                    label: methodLabel(m),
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
                  {referenceInput(method, reference, setReference, `${id}-ref`)}
                </label>
              )}
            </>
          )}

          {split && (
            <div className={styles.splitParts}>
              {parts.map((p, index) => {
                const used = new Set(
                  parts.filter((o) => o.key !== p.key).map((o) => o.method),
                );
                const cents = partCents(p);
                return (
                  <div key={p.key} className={styles.splitPart}>
                    <div className={styles.splitRow}>
                      <Select<PaymentMethod>
                        aria-label={t("invoices.payment.method")}
                        value={p.method}
                        onChange={(m) => updatePart(p.key, { method: m })}
                        options={PAYMENT_METHODS.map((m) => ({
                          value: m,
                          label: methodLabel(m),
                          disabled: used.has(m),
                        }))}
                        className={styles.splitMethod}
                      />
                      <InputNumber
                        aria-label={t("invoices.payment.amount")}
                        value={p.auto ? cents / 100 : p.amount}
                        min={0.01}
                        max={balance}
                        precision={2}
                        step={1}
                        autoFocus={index === 0}
                        inputMode="decimal"
                        suffix="₼"
                        decimalSeparator={decimalSeparator(i18n.language)}
                        status={cents <= 0 || overCents > 0 ? "error" : undefined}
                        onChange={(v) => updatePart(p.key, { amount: v, auto: false })}
                        className={styles.fullWidth}
                      />
                      <Button
                        type="text"
                        icon={<CloseOutlined />}
                        aria-label={t("invoices.payment.removeMethod")}
                        title={t("invoices.payment.removeMethod")}
                        disabled={parts.length <= 2}
                        className={parts.length <= 2 ? styles.hiddenKeepSpace : undefined}
                        onClick={() => removePart(p.key)}
                      />
                    </div>
                    {p.method !== "CASH" &&
                      referenceInput(p.method, p.reference, (v) =>
                        updatePart(p.key, { reference: v }),
                      )}
                  </div>
                );
              })}
              {parts.length < PAYMENT_METHODS.length && (
                <Button
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={addPart}
                  className={styles.splitAdd}
                >
                  {t("invoices.payment.addMethod")}
                </Button>
              )}
              <div className={styles.splitSummary}>
                <span>{t("invoices.payment.total")}</span>
                <strong className={styles.num}>
                  {money(splitCents / 100)}{" "}
                  <span className={styles.muted}>/ {money(balance)}</span>
                </strong>
              </div>
              {overCents > 0 ? (
                <span className={styles.splitError}>
                  {t("invoices.payment.overBalance", { over: money(overCents / 100) })}
                </span>
              ) : zeroPart ? (
                <span className={styles.splitError}>
                  {t("invoices.payment.zeroPart")}
                </span>
              ) : (
                overCents < 0 && (
                  <span className={styles.muted}>
                    {t("invoices.payment.partial", { rest: money(-overCents / 100) })}
                  </span>
                )
              )}
            </div>
          )}

          {error && <Alert type="error" showIcon title={error} />}
        </div>
      )}
    </AppModal>
  );
}
