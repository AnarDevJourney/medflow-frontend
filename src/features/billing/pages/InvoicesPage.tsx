import { Segmented } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSort,
} from "@components/data-table";
import { ClearFiltersButton } from "@components/ui/ClearFiltersButton";
import { DateRangeFilter } from "@components/ui/DateRangeFilter";
import { PageHeader } from "@components/ui/PageHeader";
import { ExportButton, useCanExport, useRowSelection } from "@features/exports";
import { SearchInput } from "@components/ui/SearchInput";
import { formatDate, formatDay } from "@lib/dayjs";
import { rangeToIso, type DayRange } from "@utils/dayRange";
import styles from "../components/Billing.module.css";
import { InvoiceDrawer } from "../components/InvoiceDrawer";
import { InvoiceStatusBadge } from "../components/InvoiceStatusBadge";
import { useInvoiceCounts, useInvoices } from "../hooks/useInvoices";
import type { Invoice, InvoiceFilter } from "../services/invoicesService";
import { formatMoney } from "../utils/money";

type Tab = "all" | InvoiceFilter;
const TABS: Tab[] = ["all", "DRAFT", "UNPAID", "OVERDUE", "PAID", "CANCELLED"];
// DataTable column → API sort field
const SORT_FIELDS: Record<string, string> = {
  createdAt: "createdAt",
  total: "total",
  dueDate: "dueDate",
};

// /invoices (DOC 9.1): drafts made from closed visits, to collect, paid,
// cancelled. A row (or ?open=<id> from a notification) opens the invoice.
export function InvoicesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = (TABS as string[]).includes(params.get("tab") ?? "")
    ? (params.get("tab") as Tab)
    : "all";
  const openId = params.get("open");
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DayRange>(null);
  const [sort, setSort] = useState<DataTableSort | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const counts = useInvoiceCounts();
  const filters = {
    status: tab === "all" ? undefined : tab,
    search: search || undefined,
    ...rangeToIso(range),
  };
  const listQuery = {
    page,
    limit: pageSize,
    ...filters,
    sort: sort ? `${SORT_FIELDS[sort.key]}:${sort.order}` : undefined,
  };
  const invoices = useInvoices(listQuery);
  // Ticks for "Export → selected rows" (only for those who may export)
  const canExport = useCanExport("invoices.read");
  const selection = useRowSelection<Invoice>(canExport, JSON.stringify(filters));
  const filtersActive = Boolean(search || range);

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: key === "open" },
    );

  const columns = useMemo<DataTableColumn<Invoice>[]>(
    () => [
      {
        key: "number",
        title: t("invoices.columns.number"),
        width: 170,
        hideable: false,
        render: (_, inv) => (
          <span className={styles.invoiceNumberCell}>{inv.invoiceNumber}</span>
        ),
      },
      {
        key: "patient",
        title: t("invoices.columns.patient"),
        width: 240,
        render: (_, inv) => (
          <span className={styles.serviceCell}>
            <span className={styles.serviceName}>{inv.patientName}</span>
            <span className={styles.code}>{inv.patientMrn}</span>
          </span>
        ),
      },
      {
        key: "visit",
        title: t("invoices.columns.visit"),
        width: 220,
        render: (_, inv) => (
          <span className={styles.serviceCell}>
            <span>{inv.departmentName}</span>
            <span className={styles.muted}>{inv.doctorName}</span>
          </span>
        ),
      },
      {
        key: "total",
        title: t("invoices.columns.total"),
        dataIndex: "total",
        width: 130,
        numeric: true,
        sortable: true,
        render: (_, inv) => (
          <span className={styles.price}>{formatMoney(inv.total, i18n.language)}</span>
        ),
      },
      {
        key: "balance",
        title: t("invoices.columns.balance"),
        dataIndex: "balance",
        width: 130,
        numeric: true,
        render: (_, inv) =>
          inv.status === "ISSUED" || inv.status === "PARTIALLY_PAID" ? (
            <span className={inv.isOverdue ? styles.overdueText : styles.price}>
              {formatMoney(inv.balance, i18n.language)}
            </span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        key: "status",
        title: t("invoices.columns.status"),
        dataIndex: "status",
        width: 200,
        render: (_, inv) => (
          <InvoiceStatusBadge status={inv.status} overdue={inv.isOverdue} />
        ),
      },
      {
        key: "dueDate",
        title: t("invoices.columns.dueDate"),
        dataIndex: "dueDate",
        width: 140,
        sortable: true,
        render: (_, inv) =>
          inv.dueDate ? (
            <span className={inv.isOverdue ? styles.overdueText : undefined}>
              {formatDay(inv.dueDate)}
            </span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        key: "createdAt",
        title: t("invoices.columns.createdAt"),
        dataIndex: "createdAt",
        width: 140,
        sortable: true,
        render: (_, inv) => formatDate(inv.createdAt),
      },
    ],
    [t, i18n.language],
  );

  return (
    <>
      <PageHeader title={t("invoices.title")} subtitle={t("invoices.subtitle")} />
      <Segmented<Tab>
        value={tab}
        onChange={(value) => {
          setParam("tab", value === "all" ? null : value);
          setPage(1);
        }}
        options={TABS.map((key) => ({
          value: key,
          label: (
            <span className={styles.tab} data-alert={key === "OVERDUE" || undefined}>
              {t(`invoices.tabs.${key}`)}
              {key !== "all" && counts.data && counts.data[key] > 0 && (
                <span className={styles.tabCount}>{counts.data[key]}</span>
              )}
            </span>
          ),
        }))}
        className={styles.tabs}
        data-tour="invoice-tabs"
      />
      <DataTable<Invoice>
        tableKey="invoices"
        columns={columns}
        data={invoices.data?.items}
        rowKey="id"
        loading={invoices.isFetching}
        error={invoices.error}
        onRetry={() => void invoices.refetch()}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        pagination={{
          page,
          pageSize,
          total: invoices.data?.meta.total ?? 0,
          onChange: (nextPage, nextSize) => {
            setPage(nextSize === pageSize ? nextPage : 1);
            setPageSize(nextSize);
          },
        }}
        onRowClick={(inv) => setParam("open", inv.id)}
        onViewDetails={(inv) => setParam("open", inv.id)}
        rowLabel={(inv) => inv.invoiceNumber}
        rowAccent={(inv) =>
          inv.isOverdue
            ? "var(--color-error)"
            : inv.status === "PAID"
              ? "var(--color-success)"
              : inv.status === "DRAFT"
                ? "var(--color-muted)"
                : inv.status === "CANCELLED"
                  ? "var(--color-border)"
                  : "var(--color-status-scheduled)"
        }
        rowSelection={selection.rowSelection}
        actions={
          <ExportButton
            resource="invoices"
            permission="invoices.read"
            tableKey="invoices"
            tableColumns={columns}
            query={listQuery}
            total={invoices.data?.meta.total}
            pageRows={invoices.data?.items.length ?? null}
            selectedIds={selection.selectedIds}
          />
        }
        empty={
          filtersActive
            ? {
                title: t("invoices.noMatchTitle"),
                description: t("invoices.noMatchText"),
              }
            : { title: t(`invoices.empty.${tab}`), description: t("invoices.emptyText") }
        }
        toolbar={
          <>
            <SearchInput
              placeholder={t("invoices.search")}
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              className={styles.search}
            />
            <DateRangeFilter
              value={range}
              onChange={(value) => {
                setRange(value);
                setPage(1);
              }}
            />
            <ClearFiltersButton
              active={filtersActive}
              onClear={() => {
                setSearch("");
                setRange(null);
                setPage(1);
              }}
            />
          </>
        }
      />
      <InvoiceDrawer id={openId} onClose={() => setParam("open", null)} />
    </>
  );
}
