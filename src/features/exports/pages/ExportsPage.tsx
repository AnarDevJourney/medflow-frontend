import {
  CloudDownloadOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  RedoOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Progress, Tooltip } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowMenuItem,
} from "@components/data-table";
import { PageHeader } from "@components/ui/PageHeader";
import { formatDateTime, fromNow } from "@lib/dayjs";
import { ExportStatusTag } from "../components/ExportStatusTag";
import styles from "../components/Export.module.css";
import {
  useExportActions,
  useExportErrorMessage,
  useExportFailureText,
  useExportsList,
} from "../hooks/useExports";
import type { ExportJob } from "../services/exportsService";

// 1 536 000 → "1.5 MB"
function formatSize(bytes: number | null, locale: string): string {
  if (bytes === null) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString(locale, { maximumFractionDigits: unit === 0 ? 0 : 1 })} ${units[unit]}`;
}

// /exports — the user's own files: what is being made, what is ready to
// download (for 24 h), what failed and why. Running ones update live.
export function ExportsPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const openId = params.get("open");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const list = useExportsList({ page, limit: pageSize });
  const { cancel, retry, download } = useExportActions();
  const errorText = useExportErrorMessage();
  const failureText = useExportFailureText();
  const locale = i18n.language === "en" ? "en-US" : "ru-RU";
  const n = (value: number) => value.toLocaleString(locale);

  const run = (action: Promise<unknown>, done?: string) =>
    action
      .then(() => done && void message.success(done))
      .catch((e: unknown) => void message.error(errorText(e)));

  const opened = list.data?.items.find((job) => job.id === openId) ?? null;

  const columns = useMemo<DataTableColumn<ExportJob>[]>(
    () => [
      {
        key: "file",
        title: t("exports.list.file"),
        width: 340,
        hideable: false,
        render: (_, job) => (
          <span className={styles.fileCell}>
            <span className={styles.formatIcon} data-format={job.format}>
              {job.format === "xlsx" ? <FileExcelOutlined /> : <FileTextOutlined />}
            </span>
            <span className={styles.fileText}>
              <span className={styles.fileName} title={job.fileName}>
                {job.fileName}
              </span>
              <span className={styles.fileSub}>
                {t(`exports.resources.${job.resource}`)} ·{" "}
                {t(`exports.scopeShort.${job.scope}`)} ·{" "}
                {t("exports.list.columnsCount", { count: job.columns })}
              </span>
            </span>
          </span>
        ),
      },
      {
        key: "status",
        title: t("exports.list.status"),
        width: 230,
        render: (_, job) => {
          const percent =
            job.totalRows > 0 ? Math.floor((job.processedRows / job.totalRows) * 100) : 0;
          return (
            <span className={styles.statusCell}>
              <ExportStatusTag status={job.status} />
              {job.status === "PROCESSING" && (
                <span className={styles.progress}>
                  <Progress
                    percent={percent}
                    size="small"
                    showInfo={false}
                    aria-label={t("exports.list.progress")}
                  />
                  <span className={styles.progressText}>
                    {t("exports.list.progressText", {
                      done: n(job.processedRows),
                      total: n(job.totalRows),
                      percent,
                    })}
                  </span>
                </span>
              )}
              {job.status === "FAILED" && (
                <span className={styles.reason}>{failureText(job.errorCode)}</span>
              )}
            </span>
          );
        },
      },
      {
        key: "rows",
        title: t("exports.list.rows"),
        width: 120,
        numeric: true,
        render: (_, job) => <span className={styles.tabular}>{n(job.totalRows)}</span>,
      },
      {
        key: "size",
        title: t("exports.list.size"),
        width: 110,
        numeric: true,
        render: (_, job) => (
          <span className={styles.tabular}>{formatSize(job.sizeBytes, locale)}</span>
        ),
      },
      {
        key: "createdAt",
        title: t("exports.list.created"),
        width: 180,
        render: (_, job) => (
          <span>
            {formatDateTime(job.createdAt)}
            <span className={styles.sub}>{fromNow(job.createdAt)}</span>
          </span>
        ),
      },
      {
        key: "expiresAt",
        title: t("exports.list.expires"),
        width: 170,
        render: (_, job) =>
          job.status === "READY" && job.expiresAt ? (
            <Tooltip title={formatDateTime(job.expiresAt)}>
              <span>{t("exports.list.expiresIn", { when: fromNow(job.expiresAt) })}</span>
            </Tooltip>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        key: "action",
        title: "",
        width: 150,
        hideable: false,
        render: (_, job) => {
          if (job.status === "READY") {
            return (
              <Button
                type="primary"
                size="small"
                icon={<CloudDownloadOutlined />}
                loading={download.isPending && download.variables === job.id}
                onClick={(e) => {
                  e.stopPropagation();
                  void run(download.mutateAsync(job.id));
                }}
              >
                {t("exports.actions.download")}
              </Button>
            );
          }
          if (job.status === "PENDING" || job.status === "PROCESSING") {
            return (
              <Button
                size="small"
                icon={<StopOutlined />}
                loading={cancel.isPending && cancel.variables === job.id}
                onClick={(e) => {
                  e.stopPropagation();
                  void run(cancel.mutateAsync(job.id), t("exports.actions.cancelled"));
                }}
              >
                {t("exports.actions.cancel")}
              </Button>
            );
          }
          return (
            <Button
              size="small"
              icon={<RedoOutlined />}
              loading={retry.isPending && retry.variables === job.id}
              onClick={(e) => {
                e.stopPropagation();
                void run(retry.mutateAsync(job.id), t("exports.actions.retried"));
              }}
            >
              {t("exports.actions.retry")}
            </Button>
          );
        },
      },
    ],
    // run/n are recreated each render but only read t/locale/mutations
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, locale, failureText, download.isPending, cancel.isPending, retry.isPending],
  );

  const rowActions = (job: ExportJob): DataTableRowMenuItem[] => {
    const items: DataTableRowMenuItem[] = [];
    if (job.status === "READY") {
      items.push({
        key: "download",
        icon: <CloudDownloadOutlined />,
        label: t("exports.actions.download"),
        onClick: () => void run(download.mutateAsync(job.id)),
      });
    }
    if (job.status === "PENDING" || job.status === "PROCESSING") {
      items.push({
        key: "cancel",
        icon: <StopOutlined />,
        label: t("exports.actions.cancel"),
        danger: true,
        onClick: () =>
          void run(cancel.mutateAsync(job.id), t("exports.actions.cancelled")),
      });
    }
    if (
      job.status === "FAILED" ||
      job.status === "CANCELLED" ||
      job.status === "EXPIRED"
    ) {
      items.push({
        key: "retry",
        icon: <RedoOutlined />,
        label: t("exports.actions.retry"),
        onClick: () => void run(retry.mutateAsync(job.id), t("exports.actions.retried")),
      });
    }
    return items;
  };

  const closeBanner = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("open");
        return next;
      },
      { replace: true },
    );

  return (
    <>
      <PageHeader title={t("exports.title")} subtitle={t("exports.subtitle")} />
      {opened?.status === "READY" && (
        <Alert
          type="success"
          showIcon
          closable={{ onClose: closeBanner }}
          className={styles.banner}
          title={t("exports.readyBanner", { name: opened.fileName })}
          action={
            <Button
              type="primary"
              icon={<CloudDownloadOutlined />}
              loading={download.isPending}
              onClick={() => void run(download.mutateAsync(opened.id))}
            >
              {t("exports.actions.download")}
            </Button>
          }
        />
      )}
      {opened?.status === "EXPIRED" && (
        <Alert
          type="warning"
          showIcon
          closable={{ onClose: closeBanner }}
          className={styles.banner}
          title={t("exports.expiredBanner")}
        />
      )}
      <DataTable<ExportJob>
        tableKey="exports"
        columns={columns}
        data={list.data?.items}
        rowKey="id"
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        rowActions={rowActions}
        rowLabel={(job) => job.fileName}
        rowAccent={(job) => (job.id === openId ? "var(--color-primary)" : undefined)}
        pagination={{
          page,
          pageSize,
          total: list.data?.meta.total ?? 0,
          onChange: (nextPage, nextSize) => {
            setPage(nextSize === pageSize ? nextPage : 1);
            setPageSize(nextSize);
          },
        }}
        empty={{
          title: t("exports.emptyTitle"),
          description: t("exports.emptyText"),
        }}
      />
    </>
  );
}
