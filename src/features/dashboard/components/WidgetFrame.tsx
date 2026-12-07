import {
  ArrowRightOutlined,
  EyeInvisibleOutlined,
  HolderOutlined,
} from "@ant-design/icons";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, Segmented, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { DashboardPeriod, WidgetSize } from "../services/dashboardService";
import type { PlacedWidget } from "../widgets/types";
import { widgetText } from "../widgets/text";
import { periodRange } from "../model/period";
import styles from "./Dashboard.module.css";

// One card of the grid: header (icon, title, period, link) and the chart.
// In edit mode the header becomes the drag handle and gets the size and
// hide controls.
export function WidgetFrame({
  widget,
  span,
  spanMd,
  period,
  editing,
  onResize,
  onHide,
}: {
  widget: PlacedWidget;
  // columns of 12 it takes on a wide grid (the row-filling layout)
  span: number;
  // the same at ≤1100px
  spanMd: number;
  period: DashboardPeriod;
  editing: boolean;
  onResize: (size: WidgetSize) => void;
  onHide: () => void;
}) {
  const { t } = useTranslation();
  const { def, size } = widget;
  const text = widgetText(t, def.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: def.id,
      disabled: !editing,
    });
  const { Component } = def;

  return (
    <section
      ref={setNodeRef}
      className={[styles.widget, editing && styles.editing, isDragging && styles.dragging]
        .filter(Boolean)
        .join(" ")}
      style={{
        ["--span" as string]: span,
        ["--span-md" as string]: spanMd,
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      aria-labelledby={`w-${def.id}`}
    >
      <header className={styles.widgetHeader}>
        {editing && (
          <button
            type="button"
            className={styles.handle}
            aria-label={t("dashboard.edit.move", { name: text.title })}
            {...attributes}
            {...listeners}
          >
            <HolderOutlined />
          </button>
        )}
        <span className={styles.widgetIcon} aria-hidden>
          {def.icon}
        </span>
        <div className={styles.widgetTitles}>
          <h2 id={`w-${def.id}`} className={styles.widgetTitle}>
            {text.title}
          </h2>
          <span className={styles.widgetSub}>
            {def.usesPeriod ? t(`dashboard.periods.long.${period}`) : t("dashboard.now")}
          </span>
        </div>
        {editing ? (
          <div className={styles.widgetTools}>
            {def.sizes.length > 1 && (
              <Segmented
                size="small"
                value={size}
                onChange={(v) => onResize(v as WidgetSize)}
                options={def.sizes.map((s) => ({
                  value: s,
                  label: (
                    <Tooltip title={t(`dashboard.sizes.${s}`)}>
                      <span>{t(`dashboard.sizes.short.${s}`)}</span>
                    </Tooltip>
                  ),
                }))}
                aria-label={t("dashboard.edit.size")}
              />
            )}
            <Tooltip title={t("dashboard.edit.hide")}>
              <Button
                size="small"
                type="text"
                icon={<EyeInvisibleOutlined />}
                onClick={onHide}
                aria-label={t("dashboard.edit.hideNamed", { name: text.title })}
              />
            </Tooltip>
          </div>
        ) : (
          def.link && (
            <Tooltip title={t("dashboard.open")}>
              <Link
                to={def.link}
                className={styles.widgetLink}
                aria-label={t("dashboard.open")}
              >
                <ArrowRightOutlined />
              </Link>
            </Tooltip>
          )
        )}
      </header>
      <div className={styles.widgetBody}>
        <Component range={periodRange(period)} period={period} size={size} />
      </div>
    </section>
  );
}
