import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { formatDate, formatDateTime, formatDay } from "@lib/dayjs";
import type { Invoice } from "../services/invoicesService";
import { formatMoney, serviceName } from "../utils/money";
import styles from "./InvoicePrint.module.css";

// The printable invoice / receipt (DOC 9.1 "print view"). Rendered into
// <body>; print CSS hides the app. A paid invoice prints as a receipt.
export function InvoicePrint({
  invoice,
  onDone,
}: {
  invoice: Invoice;
  onDone: () => void;
}) {
  const { t, i18n } = useTranslation();
  const money = (v: string) => formatMoney(v, i18n.language);

  useEffect(() => {
    window.addEventListener("afterprint", onDone);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", onDone);
    };
  }, [onDone]);

  const p = "invoices.print";
  return createPortal(
    <div className={styles.root} data-print-root lang={i18n.language}>
      <header className={styles.header}>
        <div>
          <div className={styles.brand}>{t("app.name")}</div>
          <div className={styles.small}>{invoice.departmentName}</div>
        </div>
        <div className={styles.right}>
          <div className={styles.title}>
            {t(invoice.status === "PAID" ? `${p}.receipt` : `${p}.invoice`)}
          </div>
          <div className={styles.number}>{invoice.invoiceNumber}</div>
          <div className={styles.small}>
            {invoice.issuedAt
              ? formatDate(invoice.issuedAt)
              : formatDate(invoice.createdAt)}
          </div>
        </div>
      </header>

      <dl className={styles.meta}>
        <div>
          <dt>{t("invoices.fields.patient")}</dt>
          <dd>{invoice.patientName}</dd>
        </div>
        <div>
          <dt>MRN</dt>
          <dd className={styles.num}>{invoice.patientMrn}</dd>
        </div>
        <div>
          <dt>{t("invoices.fields.visit")}</dt>
          <dd>{invoice.doctorName}</dd>
        </div>
        {invoice.dueDate && invoice.status !== "PAID" && (
          <div>
            <dt>{t("invoices.fields.dueDate")}</dt>
            <dd className={styles.num}>{formatDay(invoice.dueDate)}</dd>
          </div>
        )}
      </dl>

      <table className={styles.lines}>
        <thead>
          <tr>
            <th>{t("invoices.fields.service")}</th>
            <th className={styles.n}>{t("invoices.fields.quantity")}</th>
            <th className={styles.n}>{t("invoices.fields.unitPrice")}</th>
            <th className={styles.n}>{t("invoices.fields.lineTotal")}</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.id}>
              <td>
                {serviceName(
                  { name: item.description, nameAz: item.nameAz, nameRu: item.nameRu },
                  i18n.language,
                )}
              </td>
              <td className={styles.n}>{item.quantity}</td>
              <td className={styles.n}>{money(item.unitPrice)}</td>
              <td className={styles.n}>{money(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.totals}>
        <div>
          <span>{t("invoices.fields.subtotal")}</span>
          <span>{money(invoice.subtotal)}</span>
        </div>
        {Number(invoice.discountAmount) > 0 && (
          <div>
            <span>{t("invoices.fields.discount")}</span>
            <span>−{money(invoice.discountAmount)}</span>
          </div>
        )}
        <div className={styles.total}>
          <span>{t("invoices.fields.total")}</span>
          <span>{money(invoice.total)}</span>
        </div>
        {invoice.payments.map((pay) => (
          <div key={pay.id} className={styles.small}>
            <span>
              {formatDateTime(pay.paidAt)} · {t(`invoices.methods.${pay.method}`)}
            </span>
            <span>{money(pay.amount)}</span>
          </div>
        ))}
        {invoice.payments.length > 0 && (
          <div className={styles.total}>
            <span>{t("invoices.fields.balance")}</span>
            <span>{money(invoice.balance)}</span>
          </div>
        )}
      </div>
      <footer className={styles.footer}>{t(`${p}.thanks`)}</footer>
    </div>,
    document.body,
  );
}
