import {
  EditOutlined,
  PlusOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Select } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
} from "@components/data-table";
import { ClearFiltersButton } from "@components/ui/ClearFiltersButton";
import { PageHeader } from "@components/ui/PageHeader";
import { SearchInput } from "@components/ui/SearchInput";
import { useActiveDepartments } from "@features/departments/hooks/useDepartments";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { ExportButton, useCanExport, useRowSelection } from "@features/exports";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDate } from "@lib/dayjs";
import { CategoryTag } from "../components/CategoryTag";
import { PriceCell } from "../components/PriceCell";
import { ServiceModal, type ServicePreset } from "../components/ServiceModal";
import styles from "../components/Billing.module.css";
import { useCatalog, useCatalogActions } from "../hooks/useCatalog";
import {
  SERVICE_CATEGORIES,
  type CatalogService,
  type ServiceCategory,
} from "../services/billingService";
import { serviceName } from "../utils/money";

type StatusFilter = "active" | "inactive";

// /settings/prices — the price list (DOC 9.1; ADMIN, ACCOUNTANT). Prices
// change in place; old invoices keep the price they were made with.
// Departments without their own consultation price are pointed out.
export function PricesPage() {
  const { t, i18n } = useTranslation();
  const { message, modal } = App.useApp();
  const errorMessage = useErrorMessage();
  const can = useCan();
  const canManage = can("prices.manage");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ServiceCategory>();
  const [status, setStatus] = useState<StatusFilter>();
  const [editing, setEditing] = useState<CatalogService | null>(null);
  const [creating, setCreating] = useState<ServicePreset | null>(null);
  const filters = { search: search || undefined, category, status };
  const catalog = useCatalog(filters);
  // Ticks for "Export → selected rows" (only for those who may export)
  const canExport = useCanExport("prices.read");
  const selection = useRowSelection<CatalogService>(canExport, JSON.stringify(filters));
  const all = useCatalog({});
  const departments = useActiveDepartments();
  const { update } = useCatalogActions();
  const filtersActive = Boolean(search || category || status);

  // Departments that bill the general consultation price
  const codes = new Set((all.data ?? []).map((s) => s.code));
  const missing = (departments.data ?? []).filter((d) => !codes.has(`CONSULT-${d.code}`));

  const toggle = (s: CatalogService) => {
    const turnOff = s.isActive;
    void modal.confirm({
      title: t(turnOff ? "prices.deactivateTitle" : "prices.reactivateTitle", {
        code: s.code,
      }),
      content: t(turnOff ? "prices.deactivateText" : "prices.reactivateText"),
      okText: t(turnOff ? "prices.deactivate" : "prices.reactivate"),
      okButtonProps: { danger: turnOff },
      cancelText: t("common.cancel"),
      onOk: () =>
        update
          .mutateAsync({ code: s.code, isActive: !turnOff })
          .then(
            () =>
              void message.success(
                t(turnOff ? "prices.deactivated" : "prices.reactivated"),
              ),
          )
          .catch((e: unknown) => void message.error(errorMessage(e))),
    });
  };

  const columns = useMemo<DataTableColumn<CatalogService>[]>(
    () => [
      {
        key: "name",
        title: t("prices.columns.service"),
        width: 340,
        hideable: false,
        render: (_, s) => (
          <span className={styles.serviceCell}>
            <span className={styles.serviceName}>
              {serviceName(s, i18n.language)}
              {s.isFallback && (
                <span className={styles.fallback} title={t("prices.fallbackHint")}>
                  {t("prices.fallback")}
                </span>
              )}
            </span>
            <span className={styles.code}>{s.code}</span>
          </span>
        ),
      },
      {
        key: "category",
        title: t("prices.columns.category"),
        dataIndex: "category",
        width: 190,
        render: (value) => <CategoryTag category={value as ServiceCategory} />,
      },
      {
        key: "price",
        title: t("prices.columns.price"),
        dataIndex: "price",
        width: 150,
        numeric: true,
        render: (_, s) => <PriceCell service={s} editable={canManage && s.isActive} />,
      },
      {
        key: "status",
        title: t("prices.columns.status"),
        dataIndex: "isActive",
        width: 130,
        render: (value) => (
          <span className={styles.status} data-active={value ? true : undefined}>
            {value ? t("prices.status.active") : t("prices.status.inactive")}
          </span>
        ),
      },
      {
        key: "updatedAt",
        title: t("prices.columns.updated"),
        dataIndex: "updatedAt",
        width: 200,
        render: (_, s) => (
          <span className={styles.updated}>
            {formatDate(s.updatedAt)}
            {s.updatedByName && <span className={styles.muted}>{s.updatedByName}</span>}
          </span>
        ),
      },
    ],
    [t, i18n.language, canManage],
  );

  const addButton = canManage && (
    <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating({})}>
      {t("prices.addButton")}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t("prices.title")}
        subtitle={t("prices.subtitle")}
        actions={addButton}
      />
      {canManage && missing.length > 0 && (
        <Alert
          type="info"
          showIcon
          className={styles.missing}
          title={t("prices.missingTitle", { count: missing.length })}
          description={
            <span className={styles.missingList}>
              {t("prices.missingText")}
              {missing.map((d) => (
                <Button
                  key={d.id}
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() =>
                    setCreating({
                      code: `CONSULT-${d.code}`,
                      name: `${d.name} consultation`,
                    })
                  }
                >
                  {d.name}
                </Button>
              ))}
            </span>
          }
        />
      )}
      <DataTable<CatalogService>
        tableKey="prices"
        columns={columns}
        data={catalog.data}
        rowKey="code"
        loading={catalog.isFetching}
        error={catalog.error}
        onRetry={() => void catalog.refetch()}
        onRowClick={canManage ? (s) => setEditing(s) : undefined}
        rowLabel={(s) => s.code}
        rowActions={
          canManage
            ? (s) => {
                const edit: DataTableRowAction = {
                  key: "edit",
                  icon: <EditOutlined />,
                  label: t("prices.edit"),
                  onClick: () => setEditing(s),
                };
                const toggleAction: DataTableRowAction = s.isActive
                  ? {
                      key: "deactivate",
                      icon: <StopOutlined />,
                      label: t("prices.deactivate"),
                      danger: true,
                      disabled: s.isFallback,
                      onClick: () => toggle(s),
                    }
                  : {
                      key: "reactivate",
                      icon: <UndoOutlined />,
                      label: t("prices.reactivate"),
                      onClick: () => toggle(s),
                    };
                return [edit, "divider", toggleAction];
              }
            : undefined
        }
        rowAccent={(s) => (s.isActive ? "var(--color-success)" : "var(--color-muted)")}
        rowSelection={selection.rowSelection}
        actions={
          <ExportButton
            resource="prices"
            permission="prices.read"
            tableKey="prices"
            tableColumns={columns}
            query={filters}
            total={catalog.data?.length}
            pageRows={null}
            selectedIds={selection.selectedIds}
          />
        }
        empty={
          filtersActive
            ? {
                title: t("prices.noMatchTitle"),
                description: t("prices.noMatchText"),
              }
            : { title: t("prices.emptyTitle"), description: t("prices.emptyText") }
        }
        toolbar={
          <>
            <SearchInput
              placeholder={t("prices.search")}
              value={search}
              onChange={setSearch}
              className={styles.search}
            />
            <Select<ServiceCategory>
              allowClear
              placeholder={t("prices.allCategories")}
              value={category}
              onChange={setCategory}
              options={SERVICE_CATEGORIES.map((c) => ({
                value: c,
                label: t(`prices.categories.${c}`),
              }))}
              className={styles.filter}
            />
            <Select<StatusFilter>
              allowClear
              placeholder={t("prices.allStatuses")}
              value={status}
              onChange={setStatus}
              options={[
                { value: "active", label: t("prices.status.active") },
                { value: "inactive", label: t("prices.status.inactive") },
              ]}
              className={styles.filter}
            />
            <ClearFiltersButton
              active={filtersActive}
              onClear={() => {
                setSearch("");
                setCategory(undefined);
                setStatus(undefined);
              }}
            />
          </>
        }
      />
      <ServiceModal
        open={editing !== null}
        service={editing}
        onClose={() => setEditing(null)}
      />
      <ServiceModal
        open={creating !== null}
        service={null}
        preset={creating ?? undefined}
        onClose={() => setCreating(null)}
      />
    </>
  );
}
