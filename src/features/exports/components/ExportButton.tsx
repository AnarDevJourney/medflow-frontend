import { ExportOutlined } from "@ant-design/icons";
import { App, Button, Tooltip } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useTableSettings } from "tablesync";
import type { DataTableColumn } from "@components/data-table";
import type { PermissionCheck } from "@features/permissions/hooks/usePermissions";
import { PATHS } from "@router/paths";
import {
  useCanExport,
  useExportActions,
  useExportErrorMessage,
  useExportLimits,
} from "../hooks/useExports";
import { useExportColumns, type ExportColumnOption } from "../resources";
import {
  saveBlob,
  type ExportLocale,
  type ExportResource,
} from "../services/exportsService";
import { ExportModal, type ExportChoice } from "./ExportModal";

interface ExportButtonProps<T> {
  resource: ExportResource;
  // Needed besides data.export (the backend checks the same)
  permission: PermissionCheck;
  // The table: its column settings decide the default columns and order
  tableKey: string;
  tableColumns: DataTableColumn<T>[];
  // The list request as the table sends it (filters, search, sort, page)
  query: Record<string, unknown>;
  // All matching rows (meta.total), rows on this page; null page = no paging
  total: number | undefined;
  pageRows: number | null;
  selectedIds?: string[];
}

const LOCALES: ExportLocale[] = ["az", "ru", "en"];

// Visible table columns in the table's order (same rules as the table:
// saved settings first, then the column's own default)
function visibleTableKeys<T>(
  defs: DataTableColumn<T>[],
  saved: { key: string; visible: boolean }[] | null | undefined,
): string[] {
  const savedAt = new Map((saved ?? []).map((s, i) => [s.key, { ...s, i }]));
  return defs
    .map((def, defIndex) => {
      const s = savedAt.get(def.key);
      return {
        key: def.key,
        visible: def.hideable === false ? true : (s?.visible ?? !def.defaultHidden),
        order: s ? s.i : 1000 + defIndex,
      };
    })
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order)
    .map((c) => c.key);
}

// "Export" in a table's toolbar
export function ExportButton<T>({
  resource,
  permission,
  tableKey,
  tableColumns,
  query,
  total,
  pageRows,
  selectedIds = [],
}: ExportButtonProps<T>) {
  const { t, i18n } = useTranslation();
  const { notification, message } = App.useApp();
  const navigate = useNavigate();
  const allowed = useCanExport(permission);
  const [open, setOpen] = useState(false);
  // Each opening starts from the table as it is now (new key = new dialog)
  const [session, setSession] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const limits = useExportLimits(allowed && open);
  const { create } = useExportActions();
  const errorText = useExportErrorMessage();
  const { columns, sheetName } = useExportColumns(resource);
  const saved = useTableSettings(tableKey).settings?.columns;

  // Ticked: the export columns of visible table columns, in table order;
  // then every other column, unticked, in its natural order
  const rows = useMemo(() => {
    const visible = visibleTableKeys(tableColumns, saved);
    const first: ExportColumnOption[] = [];
    for (const key of visible) {
      first.push(...columns.filter((c) => c.table === key));
    }
    const rest = columns.filter((c) => !first.includes(c));
    return [
      ...first.map((option) => ({ option, checked: true })),
      ...rest.map((option) => ({ option, checked: false })),
    ];
  }, [columns, tableColumns, saved]);

  if (!allowed) return null;

  const { page, limit, ...filters } = query;

  const submit = async (choice: ExportChoice) => {
    setError(null);
    const lang = i18n.language.slice(0, 2) as ExportLocale;
    try {
      const result = await create.mutateAsync({
        resource,
        format: choice.format,
        locale: LOCALES.includes(lang) ? lang : "az",
        scope: choice.scope,
        query: filters,
        ...(choice.scope === "selected" ? { ids: selectedIds } : {}),
        ...(choice.scope === "page"
          ? { page: Number(page) || 1, limit: Number(limit) || 20 }
          : {}),
        columns: choice.columns.map(({ key, header, labels }) => ({
          key,
          header,
          ...(labels && Object.keys(labels).length > 0 ? { labels } : {}),
        })),
        sheetName,
      });
      setOpen(false);
      if (result.mode === "file") {
        saveBlob(result.blob, result.fileName);
        void message.success(t("exports.downloaded", { name: result.fileName }));
      } else {
        const key = `export-${result.job.id}`;
        notification.info({
          key,
          title: t("exports.startedTitle"),
          description: t("exports.startedText"),
          icon: <ExportOutlined />,
          duration: 8,
          actions: (
            <Button
              size="small"
              type="primary"
              onClick={() => {
                notification.destroy(key);
                void navigate(PATHS.exports);
              }}
            >
              {t("exports.openList")}
            </Button>
          ),
        });
      }
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <>
      <Tooltip title={t("exports.buttonHint")}>
        <Button
          icon={<ExportOutlined />}
          onClick={() => {
            setError(null);
            setSession((s) => s + 1);
            setOpen(true);
          }}
          disabled={!total}
        >
          {selectedIds.length > 0
            ? t("exports.buttonSelected", { count: selectedIds.length })
            : t("exports.button")}
        </Button>
      </Tooltip>
      <ExportModal
        key={session}
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={(choice) => void submit(choice)}
        submitting={create.isPending}
        title={sheetName}
        columns={rows}
        counts={{
          selected: selectedIds.length,
          page: pageRows,
          all: total ?? null,
        }}
        limits={limits.data}
        error={error}
      />
    </>
  );
}
