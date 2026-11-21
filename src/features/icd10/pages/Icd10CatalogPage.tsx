import { CheckCircleOutlined, EditOutlined, StopOutlined } from "@ant-design/icons";
import { App, Select } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { DataTable, type DataTableColumn } from "@components/data-table";
import { ClearFiltersButton } from "@components/ui/ClearFiltersButton";
import { PageHeader } from "@components/ui/PageHeader";
import { SearchInput } from "@components/ui/SearchInput";
import { icdName } from "@features/encounters/utils/icd10";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDate } from "@lib/dayjs";
import { Icd10EditModal } from "../components/Icd10EditModal";
import { useIcd10Catalog, useUpdateIcd10 } from "../hooks/useIcd10Catalog";
import type { CatalogStatus, Icd10Code } from "../services/icd10Service";
import styles from "./Icd10CatalogPage.module.css";

const CHAPTERS = Array.from({ length: 22 }, (_, i) => i + 1);
const STATUSES: CatalogStatus[] = ["all", "active", "inactive"];

// /settings/diagnoses — the ICD-10 catalogue (DOC 9.1 admin). The list is
// the international standard: admins switch codes off for doctors, give
// them Azerbaijani / Russian names and synonyms, but never invent codes.
// Filters and page live in the URL.
export function Icd10CatalogPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const chapterNo = Number(params.get("chapter")) || undefined;
  const statusParam = params.get("status") as CatalogStatus | null;
  const status: CatalogStatus =
    statusParam && STATUSES.includes(statusParam) ? statusParam : "all";
  // translations filter: all | named (has az/ru) | review (unchecked machine translation)
  const names = params.get("names");
  const named = names === "named";
  const unverified = names === "review";
  const page = Number(params.get("page")) || 1;
  const pageSize = Number(params.get("size")) || 20;
  const update = (patch: Record<string, string | number | undefined>, keepPage = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          if (value === undefined || value === "") next.delete(key);
          else next.set(key, String(value));
        }
        if (!keepPage) next.delete("page");
        return next;
      },
      { replace: true },
    );

  const catalog = useIcd10Catalog({
    page,
    limit: pageSize,
    search: search || undefined,
    chapterNo,
    status: status === "all" ? undefined : status,
    named: named || undefined,
    unverified: unverified || undefined,
  });
  const toggle = useUpdateIcd10();
  const [editCode, setEditCode] = useState<string | null>(null);
  const editing = catalog.data?.items.find((c) => c.code === editCode) ?? null;
  const filtersActive = Boolean(search || chapterNo || status !== "all" || names);
  const resetFilters = () =>
    update({ q: undefined, chapter: undefined, status: undefined, names: undefined });

  const setActive = (c: Icd10Code, isActive: boolean) =>
    toggle.mutate(
      { code: c.code, changes: { isActive } },
      {
        onSuccess: () =>
          void message.success(
            t(isActive ? "icd10.activated" : "icd10.deactivated", { code: c.code }),
          ),
        onError: (error) => void message.error(errorMessage(error)),
      },
    );

  const columns = useMemo<DataTableColumn<Icd10Code>[]>(
    () => [
      {
        key: "code",
        title: t("icd10.columns.code"),
        dataIndex: "code",
        width: 100,
        hideable: false,
        render: (value) => <span className={styles.code}>{String(value)}</span>,
      },
      {
        key: "name",
        title: t("icd10.columns.name"),
        width: 420,
        hideable: false,
        render: (_, c) => {
          const local = icdName(c, i18n.language);
          return (
            <span className={styles.name}>
              <span className={styles.nameMain}>
                {local}
                {!c.isLeaf && (
                  <span className={styles.category}>{t("icd10.category")}</span>
                )}
              </span>
              {local !== c.titleEn && <span className={styles.nameSub}>{c.titleEn}</span>}
              {c.synonyms.length > 0 && (
                <span className={styles.synonyms}>{c.synonyms.join(", ")}</span>
              )}
            </span>
          );
        },
      },
      {
        key: "languages",
        title: t("icd10.columns.languages"),
        width: 120,
        render: (_, c) => (
          <span className={styles.langs}>
            {(["Az", "Ru"] as const).map((lang) => {
              const name = c[`title${lang}`];
              const state = !name
                ? "missing"
                : c[`title${lang}Verified`]
                  ? "verified"
                  : "auto";
              return (
                <span key={lang} data-state={state} title={t(`icd10.langState.${state}`)}>
                  {lang.toUpperCase()}
                </span>
              );
            })}
          </span>
        ),
      },
      {
        key: "chapter",
        title: t("icd10.columns.chapter"),
        width: 280,
        render: (_, c) => (
          <span className={styles.chapter}>
            {t(`icd10.chapters.${c.chapterNo}`, { defaultValue: c.chapter })}
          </span>
        ),
      },
      {
        key: "status",
        title: t("icd10.columns.status"),
        dataIndex: "isActive",
        width: 120,
        render: (value) => (
          <span className={styles.status} data-active={value ? true : undefined}>
            {value ? t("icd10.status.active") : t("icd10.status.inactive")}
          </span>
        ),
      },
      {
        key: "updated",
        title: t("icd10.columns.updated"),
        width: 180,
        defaultHidden: true,
        render: (_, c) =>
          c.updatedAt ? (
            <span className={styles.nameSub}>
              {formatDate(c.updatedAt)} · {c.updatedByName}
            </span>
          ) : (
            <span className={styles.nameSub}>—</span>
          ),
      },
    ],
    [t, i18n.language],
  );

  return (
    <>
      <PageHeader title={t("icd10.title")} subtitle={t("icd10.subtitle")} />
      <DataTable<Icd10Code>
        tableKey="icd10"
        columns={columns}
        data={catalog.data?.items}
        rowKey="code"
        loading={catalog.isFetching}
        error={catalog.error}
        onRetry={() => void catalog.refetch()}
        pagination={{
          page,
          pageSize,
          total: catalog.data?.meta.total ?? 0,
          onChange: (nextPage, nextSize) =>
            update(
              {
                page: nextSize === pageSize && nextPage > 1 ? nextPage : undefined,
                size: nextSize === 20 ? undefined : nextSize,
              },
              true,
            ),
        }}
        onRowClick={(c) => setEditCode(c.code)}
        rowLabel={(c) => `${c.code} ${icdName(c, i18n.language)}`}
        rowActions={(c) => [
          {
            key: "edit",
            icon: <EditOutlined />,
            label: t("icd10.edit.action"),
            onClick: () => setEditCode(c.code),
          },
          "divider",
          c.isActive
            ? {
                key: "deactivate",
                icon: <StopOutlined />,
                label: t("icd10.deactivate"),
                danger: true,
                onClick: () => setActive(c, false),
              }
            : {
                key: "activate",
                icon: <CheckCircleOutlined />,
                label: t("icd10.activate"),
                onClick: () => setActive(c, true),
              },
        ]}
        rowAccent={(c) => (c.isActive ? undefined : "var(--color-muted)")}
        empty={{
          title: t("icd10.noMatchTitle"),
          description: t("icd10.noMatchText"),
        }}
        toolbar={
          <>
            <SearchInput
              placeholder={t("icd10.search")}
              value={search}
              onChange={(value) => update({ q: value })}
              className={styles.search}
            />
            <Select<number>
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              placeholder={t("icd10.allChapters")}
              value={chapterNo}
              onChange={(value) => update({ chapter: value })}
              options={CHAPTERS.map((n) => ({
                value: n,
                label: `${n}. ${t(`icd10.chapters.${n}`)}`,
              }))}
              popupMatchSelectWidth={false}
              className={styles.chapterFilter}
              aria-label={t("icd10.columns.chapter")}
            />
            <Select<CatalogStatus>
              value={status}
              onChange={(value) =>
                update({ status: value === "all" ? undefined : value })
              }
              options={STATUSES.map((s) => ({
                value: s,
                label: t(`icd10.statusFilter.${s}`),
              }))}
              className={styles.filter}
              aria-label={t("icd10.columns.status")}
            />
            <Select<"all" | "named" | "review">
              value={named ? "named" : unverified ? "review" : "all"}
              onChange={(value) => update({ names: value === "all" ? undefined : value })}
              options={[
                { value: "all", label: t("icd10.namedFilter.all") },
                { value: "named", label: t("icd10.namedFilter.named") },
                { value: "review", label: t("icd10.namedFilter.review") },
              ]}
              popupMatchSelectWidth={false}
              className={styles.filter}
              aria-label={t("icd10.columns.languages")}
            />
            <ClearFiltersButton active={filtersActive} onClear={resetFilters} />
          </>
        }
      />
      <Icd10EditModal code={editing} onClose={() => setEditCode(null)} />
    </>
  );
}
