import {
  CheckOutlined,
  DeleteOutlined,
  DollarOutlined,
  PrinterOutlined,
  FileTextOutlined,
  PlusOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, InputNumber, Select, Skeleton, Tooltip } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  DetailDrawer,
  DetailHeader,
  DetailList,
  DetailSection,
} from "@components/drawer";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDate, formatDateTime, formatDay } from "@lib/dayjs";
import { patientPath } from "@router/paths";
import { useCatalog } from "../hooks/useCatalog";
import { useInvoice, useInvoiceActions } from "../hooks/useInvoices";
import type { Invoice } from "../services/invoicesService";
import { decimalSeparator, formatMoney, serviceName } from "../utils/money";
import styles from "./Billing.module.css";
import { CancelInvoiceModal } from "./CancelInvoiceModal";
import { InvoicePrint } from "./InvoicePrint";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";
import { PaymentModal } from "./PaymentModal";
import { HelpHint } from "@features/help";

// One invoice (DOC 9.1 "invoice drawer"). A DRAFT is edited right here by
// the accountant: lines, quantities, discount; then issued. Issued ones
// are read-only (payments come in 9.4) and can be cancelled while unpaid.
export function InvoiceDrawer({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message, modal } = App.useApp();
  const errorMessage = useErrorMessage();
  const can = useCan();
  const query = useInvoice(id);
  const invoice = query.data;
  const actions = useInvoiceActions();
  const manage = can("invoices.manage");
  const draft = invoice?.status === "DRAFT";
  const editable = manage && draft;
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  const [printing, setPrinting] = useState(false);
  const stopPrinting = useCallback(() => setPrinting(false), []);
  const payable =
    can("payments.create") &&
    invoice !== undefined &&
    (invoice.status === "ISSUED" || invoice.status === "PARTIALLY_PAID");
  const printable =
    invoice !== undefined && invoice.status !== "DRAFT" && invoice.status !== "CANCELLED";
  const money = (v: string) => formatMoney(v, i18n.language);

  // The server's rule (discount above subtotal, switched-off service …)
  const fail = (e: unknown) => {
    const reason = isApiError(e)
      ? (e.details as { reason?: unknown } | null)?.reason
      : undefined;
    const known = typeof reason === "string" && t(`invoices.reasons.${reason}`, "");
    void message.error(known || errorMessage(e));
  };

  const issue = (inv: Invoice) =>
    void modal.confirm({
      title: t("invoices.issueTitle", { number: inv.invoiceNumber }),
      content: t("invoices.issueText", { total: money(inv.total) }),
      okText: t("invoices.issue"),
      // "Cancel" would read like cancelling the invoice
      cancelText: t("common.close"),
      onOk: () =>
        actions.issue
          .mutateAsync(inv.id)
          .then(
            (saved) =>
              void message.success(
                t("invoices.issued", {
                  number: saved.invoiceNumber,
                  date: formatDay(saved.dueDate!),
                }),
              ),
          )
          .catch(fail),
    });

  const canCancel =
    manage &&
    invoice !== undefined &&
    (invoice.status === "DRAFT" || invoice.status === "ISSUED") &&
    Number(invoice.paidAmount) === 0;

  return (
    <DetailDrawer
      open={id !== null}
      onClose={onClose}
      title={t("invoices.drawerTitle")}
      size={680}
      actions={
        invoice &&
        (canCancel || editable || payable || printable) && (
          <>
            {printable && (
              <Button icon={<PrinterOutlined />} onClick={() => setPrinting(true)}>
                {t(
                  invoice.status === "PAID"
                    ? "invoices.printReceipt"
                    : "invoices.printInvoice",
                )}
              </Button>
            )}
            {canCancel && (
              <Button danger icon={<StopOutlined />} onClick={() => setCancelling(true)}>
                {t("invoices.cancel")}
              </Button>
            )}
            {payable && (
              <Button
                type="primary"
                icon={<DollarOutlined />}
                onClick={() => setPaying(true)}
              >
                {t("invoices.payment.open")}
              </Button>
            )}
            {editable && (
              <Button
                type="primary"
                icon={<CheckOutlined />}
                disabled={invoice.items.length === 0}
                loading={actions.issue.isPending}
                onClick={() => issue(invoice)}
              >
                {t("invoices.issue")}
              </Button>
            )}
          </>
        )
      }
    >
      {query.error ? (
        <Alert type="error" showIcon title={errorMessage(query.error)} />
      ) : !invoice ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : (
        <div className={styles.drawerBody}>
          <DetailHeader
            media={
              <span className={styles.invoiceIcon} aria-hidden="true">
                <FileTextOutlined />
              </span>
            }
            title={<span className={styles.invoiceNumber}>{invoice.invoiceNumber}</span>}
            subtitle={t("invoices.createdOn", {
              date: formatDateTime(invoice.createdAt),
            })}
            tags={
              <InvoiceStatusBadge status={invoice.status} overdue={invoice.isOverdue} />
            }
          />

          {invoice.status === "CANCELLED" && (
            <Alert
              type="warning"
              showIcon
              title={t("invoices.cancelledOn", {
                date: formatDateTime(invoice.cancelledAt!),
              })}
              description={invoice.cancelReason}
            />
          )}
          {editable && <p className={styles.draftNote}>{t("invoices.draftNote")}</p>}

          <DetailSection title={t("invoices.sections.patient")}>
            <DetailList
              items={[
                {
                  label: t("invoices.fields.patient"),
                  value: can("patients.read") ? (
                    <Link to={patientPath(invoice.patientId)}>{invoice.patientName}</Link>
                  ) : (
                    invoice.patientName
                  ),
                },
                {
                  label: "MRN",
                  value: <span className={styles.num}>{invoice.patientMrn}</span>,
                },
                { label: t("invoices.fields.email"), value: invoice.patientEmail },
                {
                  label: t("invoices.fields.visit"),
                  value: `${invoice.doctorName} · ${invoice.departmentName}`,
                },
              ]}
            />
          </DetailSection>

          <DetailSection
            title={
              <>
                {t("invoices.sections.lines")}
                {editable && <HelpHint id="invoiceDraft" />}
              </>
            }
          >
            <table className={styles.lines}>
              <thead>
                <tr>
                  <th scope="col">{t("invoices.fields.service")}</th>
                  <th scope="col" className={styles.numCol}>
                    {t("invoices.fields.quantity")}
                  </th>
                  <th scope="col" className={styles.numCol}>
                    {t("invoices.fields.unitPrice")}
                  </th>
                  <th scope="col" className={styles.numCol}>
                    {t("invoices.fields.lineTotal")}
                  </th>
                  {editable && (
                    <th scope="col">
                      <span className="sr-only">{t("invoices.removeLine")}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {invoice.items.length === 0 && (
                  <tr>
                    <td colSpan={editable ? 5 : 4} className={styles.muted}>
                      {t("invoices.noLines")}
                    </td>
                  </tr>
                )}
                {invoice.items.map((item) => {
                  const name = serviceName(
                    { name: item.description, nameAz: item.nameAz, nameRu: item.nameRu },
                    i18n.language,
                  );
                  return (
                    <tr key={item.id}>
                      <th scope="row">
                        <span className={styles.lineName}>{name}</span>
                        <span className={styles.code}>{item.serviceCode}</span>
                      </th>
                      <td className={styles.numCol}>
                        {editable ? (
                          <InputNumber
                            size="small"
                            min={1}
                            max={99}
                            precision={0}
                            value={item.quantity}
                            aria-label={t("invoices.quantityFor", { name })}
                            onChange={(v) => {
                              if (v && v !== item.quantity) {
                                actions.setQuantity.mutate(
                                  { id: invoice.id, itemId: item.id, quantity: v },
                                  { onError: fail },
                                );
                              }
                            }}
                            className={styles.qtyInput}
                          />
                        ) : (
                          item.quantity
                        )}
                      </td>
                      <td className={styles.numCol}>{money(item.unitPrice)}</td>
                      <td className={`${styles.numCol} ${styles.strong}`}>
                        {money(item.lineTotal)}
                      </td>
                      {editable && (
                        <td className={styles.actionCol}>
                          <Tooltip title={t("invoices.removeLine")}>
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              aria-label={t("invoices.removeLineFor", { name })}
                              loading={
                                actions.removeItem.isPending &&
                                actions.removeItem.variables?.itemId === item.id
                              }
                              onClick={() =>
                                actions.removeItem.mutate(
                                  { id: invoice.id, itemId: item.id },
                                  { onError: fail },
                                )
                              }
                            />
                          </Tooltip>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {editable && <AddService invoice={invoice} onError={fail} />}
          </DetailSection>

          <div className={styles.totals}>
            <div>
              <span>{t("invoices.fields.subtotal")}</span>
              <span className={styles.num}>{money(invoice.subtotal)}</span>
            </div>
            <div>
              <span>{t("invoices.fields.discount")}</span>
              {editable ? (
                <DiscountInput invoice={invoice} onError={fail} />
              ) : (
                <span className={styles.num}>
                  {Number(invoice.discountAmount) > 0
                    ? `−${money(invoice.discountAmount)}`
                    : "—"}
                </span>
              )}
            </div>
            <div className={styles.totalRow}>
              <span>{t("invoices.fields.total")}</span>
              <span className={styles.num}>{money(invoice.total)}</span>
            </div>
            {invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (
              <>
                <div>
                  <span>{t("invoices.fields.paid")}</span>
                  <span className={styles.num}>{money(invoice.paidAmount)}</span>
                </div>
                <div
                  className={styles.balanceRow}
                  data-overdue={invoice.isOverdue || undefined}
                >
                  <span>{t("invoices.fields.balance")}</span>
                  <span className={styles.num}>{money(invoice.balance)}</span>
                </div>
              </>
            )}
          </div>

          {invoice.payments.length > 0 && (
            <DetailSection title={t("invoices.sections.payments")}>
              <ul className={styles.paymentList}>
                {invoice.payments.map((pay) => (
                  <li key={pay.id}>
                    <span className={styles.paymentMethod}>
                      {t(`invoices.methods.${pay.method}`)}
                      {pay.reference && (
                        <span className={styles.muted}> · {pay.reference}</span>
                      )}
                    </span>
                    <span className={styles.muted}>
                      {formatDateTime(pay.paidAt)} · {pay.receivedByName}
                    </span>
                    <span className={`${styles.num} ${styles.strong}`}>
                      {money(pay.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </DetailSection>
          )}

          {invoice.issuedAt && (
            <DetailSection title={t("invoices.sections.dates")}>
              <DetailList
                items={[
                  {
                    label: t("invoices.fields.issuedAt"),
                    value: formatDate(invoice.issuedAt),
                  },
                  {
                    label: t("invoices.fields.dueDate"),
                    value: invoice.dueDate && (
                      <span
                        className={invoice.isOverdue ? styles.overdueText : undefined}
                      >
                        {formatDay(invoice.dueDate)}
                      </span>
                    ),
                  },
                ]}
              />
            </DetailSection>
          )}
        </div>
      )}
      {invoice && (
        <PaymentModal
          invoice={paying ? invoice : null}
          onClose={() => setPaying(false)}
        />
      )}
      {invoice && printing && <InvoicePrint invoice={invoice} onDone={stopPrinting} />}
      {invoice && (
        <CancelInvoiceModal
          invoice={cancelling ? invoice : null}
          onClose={() => setCancelling(false)}
        />
      )}
    </DetailDrawer>
  );
}

// Pick a service of the price list → a new line (or +1 on an existing one)
function AddService({
  invoice,
  onError,
}: {
  invoice: Invoice;
  onError: (e: unknown) => void;
}) {
  const { t, i18n } = useTranslation();
  const catalog = useCatalog({ status: "active" });
  const { addItem } = useInvoiceActions();
  const [code, setCode] = useState<string | null>(null);
  const add = () => {
    if (!code) return;
    addItem.mutate({ id: invoice.id, code }, { onSuccess: () => setCode(null), onError });
  };
  return (
    <div className={styles.addLine}>
      <Select<string>
        showSearch={{ optionFilterProp: "search" }}
        value={code}
        onChange={setCode}
        placeholder={t("invoices.addServicePlaceholder")}
        aria-label={t("invoices.addServicePlaceholder")}
        loading={catalog.isLoading}
        options={(catalog.data ?? []).map((s) => ({
          value: s.code,
          label: `${serviceName(s, i18n.language)} · ${formatMoney(s.price, i18n.language)}`,
          search: `${s.code} ${s.name} ${s.nameAz ?? ""} ${s.nameRu ?? ""}`,
        }))}
        className={styles.addSelect}
        popupMatchSelectWidth={false}
      />
      <Button
        icon={<PlusOutlined />}
        disabled={!code}
        loading={addItem.isPending}
        onClick={add}
      >
        {t("invoices.addLine")}
      </Button>
    </div>
  );
}

// The discount in AZN; saved when the field is left or Enter is pressed
function DiscountInput({
  invoice,
  onError,
}: {
  invoice: Invoice;
  onError: (e: unknown) => void;
}) {
  const { t, i18n } = useTranslation();
  const { discount } = useInvoiceActions();
  const [value, setValue] = useState<number | null>(Number(invoice.discountAmount));
  const [seen, setSeen] = useState(invoice.discountAmount);
  if (seen !== invoice.discountAmount) {
    setSeen(invoice.discountAmount);
    setValue(Number(invoice.discountAmount));
  }
  const save = () => {
    const amount = value ?? 0;
    if (amount.toFixed(2) === Number(invoice.discountAmount).toFixed(2)) return;
    discount.mutate(
      { id: invoice.id, amount },
      { onError: (e) => (setValue(Number(invoice.discountAmount)), onError(e)) },
    );
  };
  return (
    <InputNumber
      size="small"
      min={0}
      max={Number(invoice.subtotal)}
      precision={2}
      step={1}
      value={value}
      onChange={setValue}
      onBlur={save}
      onPressEnter={save}
      suffix="₼"
      decimalSeparator={decimalSeparator(i18n.language)}
      aria-label={t("invoices.fields.discount")}
      className={styles.discountInput}
    />
  );
}
