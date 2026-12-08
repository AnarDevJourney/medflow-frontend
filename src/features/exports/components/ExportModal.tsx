import {
  CheckSquareOutlined,
  CloudDownloadOutlined,
  ExportOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  HolderOutlined,
  InfoCircleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Alert, Button, Checkbox } from "antd";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import type { ExportColumnOption } from "../resources";
import type { ExportFormat, ExportLimits, ExportScope } from "../services/exportsService";
import styles from "./Export.module.css";

export interface ExportChoice {
  scope: ExportScope;
  format: ExportFormat;
  columns: ExportColumnOption[]; // ticked ones, in file order
}

interface ColumnRow {
  option: ExportColumnOption;
  checked: boolean;
}

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (choice: ExportChoice) => void;
  submitting: boolean;
  title: string; // the table's name
  // Every column, visible-in-table ones first (ticked) in the table's order
  columns: ColumnRow[];
  counts: { selected: number; page: number | null; all: number | null };
  limits: ExportLimits | undefined;
  error: string | null;
}

const FORMAT_KEY = "medflow.export.format";
const readFormat = (): ExportFormat => {
  try {
    return localStorage.getItem(FORMAT_KEY) === "csv" ? "csv" : "xlsx";
  } catch {
    return "xlsx";
  }
};

const ROW_HEIGHT_HINT = 36;

// Columns move only up and down
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

// The export dialog (WYSIWYG: the table's filters, search and sort are
// always applied). Rows · format · columns, then one button.
export function ExportModal({
  open,
  onClose,
  onSubmit,
  submitting,
  title,
  columns: initial,
  counts,
  limits,
  error,
}: ExportModalProps) {
  const { t, i18n } = useTranslation();
  const n = (value: number) =>
    value.toLocaleString(i18n.language === "en" ? "en-US" : "ru-RU");

  const [rows, setRows] = useState<ColumnRow[]>(initial);
  const [format, setFormat] = useState<ExportFormat>(readFormat);
  // Fresh defaults on every opening: the parent remounts the dialog
  const [scope, setScope] = useState<ExportScope>(
    counts.selected > 0 ? "selected" : "all",
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setRows((list) => {
      const from = list.findIndex((r) => r.option.key === active.id);
      const to = list.findIndex((r) => r.option.key === over.id);
      return arrayMove(list, from, to);
    });
  };

  const toggle = (key: string) =>
    setRows((list) =>
      list.map((r) => (r.option.key === key ? { ...r, checked: !r.checked } : r)),
    );
  const setAll = (checked: boolean) =>
    setRows((list) => list.map((r) => ({ ...r, checked })));

  const ticked = rows.filter((r) => r.checked);
  const rowCount =
    scope === "selected" ? counts.selected : scope === "page" ? counts.page : counts.all;

  const maxRows = limits?.maxRows ?? Infinity;
  const syncMax = limits?.syncMaxRows ?? Infinity;
  const maxIds = limits?.maxSelectedIds ?? Infinity;
  const tooLarge = scope === "all" && counts.all !== null && counts.all > maxRows;
  const tooManyIds = scope === "selected" && counts.selected > maxIds;
  const background = rowCount !== null && rowCount > syncMax && !tooLarge;
  const blocked =
    ticked.length === 0 || tooLarge || tooManyIds || !rowCount || rowCount === 0;

  const scopes = useMemo(() => {
    const list: {
      value: ExportScope;
      label: string;
      count: number | null;
      off?: boolean;
    }[] = [
      {
        value: "selected",
        label: t("exports.scope.selected"),
        count: counts.selected,
        off: counts.selected === 0,
      },
    ];
    if (counts.page !== null) {
      list.push({ value: "page", label: t("exports.scope.page"), count: counts.page });
    }
    list.push({ value: "all", label: t("exports.scope.all"), count: counts.all });
    return list;
  }, [t, counts]);

  const submit = () => {
    try {
      localStorage.setItem(FORMAT_KEY, format);
    } catch {
      // the choice is just not remembered
    }
    onSubmit({ scope, format, columns: ticked.map((r) => r.option) });
  };

  let note: ReactNode = null;
  if (tooLarge) {
    note = (
      <Alert
        type="error"
        showIcon
        icon={<WarningOutlined />}
        title={t("exports.errors.tooLarge", {
          limit: n(maxRows),
          rows: n(counts.all ?? 0),
        })}
      />
    );
  } else if (tooManyIds) {
    note = (
      <Alert
        type="error"
        showIcon
        title={t("exports.errors.tooManySelected", { limit: n(maxIds) })}
      />
    );
  } else if (background) {
    note = (
      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        title={t("exports.backgroundHint", { limit: n(syncMax) })}
      />
    );
  }

  return (
    <AppModal
      open={open}
      onClose={onClose}
      size={560}
      icon={<ExportOutlined />}
      title={t("exports.dialogTitle", { name: title })}
      description={t("exports.dialogText")}
      primaryAction={{
        label:
          rowCount && !blocked
            ? t("exports.submitCount", { count: rowCount, rows: n(rowCount) })
            : t("exports.submit"),
        icon: background ? <ExportOutlined /> : <CloudDownloadOutlined />,
        onClick: submit,
        loading: submitting,
        disabled: blocked,
      }}
      cancelText={t("common.cancel")}
    >
      <div className={styles.dialog}>
        <section className={styles.section} aria-labelledby="export-rows">
          <h3 id="export-rows" className={styles.sectionTitle}>
            {t("exports.rowsTitle")}
          </h3>
          <div className={styles.choices} role="radiogroup">
            {scopes.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={scope === s.value}
                disabled={s.off}
                className={styles.choice}
                data-active={scope === s.value || undefined}
                onClick={() => setScope(s.value)}
              >
                <span className={styles.choiceLabel}>{s.label}</span>
                <span className={styles.choiceCount}>
                  {s.count === null
                    ? "…"
                    : t("exports.records", { count: s.count, value: n(s.count) })}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="export-format">
          <h3 id="export-format" className={styles.sectionTitle}>
            {t("exports.formatTitle")}
          </h3>
          <div className={styles.choices} role="radiogroup">
            {(
              [
                ["xlsx", <FileExcelOutlined key="x" />],
                ["csv", <FileTextOutlined key="c" />],
              ] as const
            ).map(([value, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={format === value}
                className={`${styles.choice} ${styles.formatChoice}`}
                data-active={format === value || undefined}
                onClick={() => setFormat(value)}
              >
                <span className={styles.formatIcon} data-format={value}>
                  {icon}
                </span>
                <span className={styles.formatText}>
                  <span className={styles.choiceLabel}>{value.toUpperCase()}</span>
                  <span className={styles.choiceCount}>
                    {t(`exports.formats.${value}`)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="export-columns">
          <div className={styles.sectionHead}>
            <h3 id="export-columns" className={styles.sectionTitle}>
              {t("exports.columnsTitle")}
              <span className={styles.counter}>
                {t("exports.columnsCount", { count: ticked.length, total: rows.length })}
              </span>
            </h3>
            <span className={styles.links}>
              <Button
                type="link"
                size="small"
                icon={<CheckSquareOutlined />}
                onClick={() => setAll(true)}
              >
                {t("exports.selectAll")}
              </Button>
              <Button type="link" size="small" onClick={() => setRows(initial)}>
                {t("exports.asInTable")}
              </Button>
            </span>
          </div>
          <p className={styles.hint}>{t("exports.columnsHint")}</p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={rows.map((r) => r.option.key)}
              strategy={verticalListSortingStrategy}
            >
              <ul
                className={styles.columnList}
                style={{ maxHeight: ROW_HEIGHT_HINT * 8.5 }}
              >
                {rows.map((r) => (
                  <SortableColumn
                    key={r.option.key}
                    row={r}
                    onToggle={() => toggle(r.option.key)}
                    dragLabel={t("exports.dragColumn", { name: r.option.header })}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
          {ticked.length === 0 && (
            <p className={styles.error}>{t("exports.noColumns")}</p>
          )}
        </section>

        {note}
        {error && <Alert type="error" showIcon title={error} />}
      </div>
    </AppModal>
  );
}

function SortableColumn({
  row,
  onToggle,
  dragLabel,
}: {
  row: ColumnRow;
  onToggle: () => void;
  dragLabel: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.option.key });
  return (
    <li
      ref={setNodeRef}
      className={styles.columnRow}
      data-dragging={isDragging || undefined}
      data-off={!row.checked || undefined}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className={styles.handle}
        aria-label={dragLabel}
        {...attributes}
        {...listeners}
      >
        <HolderOutlined />
      </button>
      <Checkbox checked={row.checked} onChange={onToggle} className={styles.columnCheck}>
        {row.option.header}
      </Checkbox>
    </li>
  );
}
