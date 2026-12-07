import {
  CheckOutlined,
  DragOutlined,
  EditOutlined,
  LayoutOutlined,
  PlusOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { App, Button, Segmented, Skeleton } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@components/ui/EmptyState";
import { RoleTag } from "@components/ui/RoleTag";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { toClinicTime } from "@lib/dayjs";
import { WidgetFrame } from "../components/WidgetFrame";
import { WidgetGallery } from "../components/WidgetGallery";
import styles from "../components/Dashboard.module.css";
import {
  useDashboardSettings,
  useDashboardSettingsActions,
} from "../hooks/useDashboardSettings";
import { MEDIUM, packRows, resolveLayout, toSaved } from "../model/layout";
import { DEFAULT_PERIOD, PERIODS } from "../model/period";
import type { DashboardPeriod, WidgetSize } from "../services/dashboardService";
import { WIDGETS } from "../widgets/registry";
import type { PlacedWidget } from "../widgets/types";

const greetingKey = (hour: number) =>
  hour < 5 ? "evening" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

// Customizable home page: a 12-column grid of widgets from every module
// the user's permissions allow. Order, size and visibility are per user
// (configurations-service); edit mode turns on drag & drop.
export function DashboardPage() {
  const { t } = useTranslation();
  const { modal } = App.useApp();
  const { data: user } = useCurrentUser();
  const can = useCan();
  const settings = useDashboardSettings(user?.id);
  const actions = useDashboardSettingsActions(user?.id);
  const [editing, setEditing] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const allowed = useMemo(() => WIDGETS.filter((w) => can(w.permission)), [can]);
  const layout = useMemo(
    () => (settings ? resolveLayout(settings.widgets, allowed) : []),
    [settings, allowed],
  );
  const visible = layout.filter((w) => !w.hidden);
  const spans = packRows(visible.map((w) => w.size));
  const spansMd = packRows(
    visible.map((w) => w.size),
    MEDIUM,
  );
  const period: DashboardPeriod = settings?.period ?? DEFAULT_PERIOD;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!user) return null;
  const now = toClinicTime(new Date());

  const save = (next: PlacedWidget[]) =>
    actions.update({ widgets: toSaved(next, settings?.widgets ?? null) });
  const change = (id: string, patch: Partial<Pick<PlacedWidget, "size" | "hidden">>) =>
    save(layout.map((w) => (w.def.id === id ? { ...w, ...patch } : w)));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = layout.findIndex((w) => w.def.id === active.id);
    const to = layout.findIndex((w) => w.def.id === over.id);
    if (from < 0 || to < 0) return;
    save(arrayMove(layout, from, to));
  };

  const confirmReset = () =>
    modal.confirm({
      title: t("dashboard.edit.resetTitle"),
      content: t("dashboard.edit.resetText"),
      okText: t("dashboard.edit.reset"),
      cancelText: t("common.cancel"),
      onOk: () => actions.reset(),
    });

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <p className={styles.date}>{now.format("dddd, D MMMM YYYY")}</p>
          <h1 className={styles.greeting}>
            {t(`dashboard.greeting.${greetingKey(now.hour())}`, { name: user.firstName })}
          </h1>
          <p className={styles.lead}>
            <RoleTag role={user.role} /> {t("dashboard.lead")}
          </p>
        </div>
        <div className={styles.heroTools}>
          <Segmented
            value={period}
            onChange={(v) => actions.update({ period: v as DashboardPeriod })}
            options={PERIODS.map((p) => ({
              value: p,
              label: t(`dashboard.periods.short.${p}`),
            }))}
            aria-label={t("dashboard.period")}
          />
          {editing ? (
            <Button
              type="primary"
              icon={<CheckOutlined />}
              onClick={() => setEditing(false)}
            >
              {t("dashboard.edit.done")}
            </Button>
          ) : (
            <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
              {t("dashboard.edit.start")}
            </Button>
          )}
        </div>
      </section>

      {editing && (
        <div
          className={styles.editBar}
          role="region"
          aria-label={t("dashboard.edit.start")}
        >
          <span className={styles.editHint}>
            <DragOutlined aria-hidden />
            {t("dashboard.edit.hint")}
          </span>
          <Button icon={<PlusOutlined />} onClick={() => setGalleryOpen(true)}>
            {t("dashboard.edit.add")}
          </Button>
          <Button icon={<UndoOutlined />} onClick={confirmReset}>
            {t("dashboard.edit.reset")}
          </Button>
          <Button
            type="primary"
            icon={<CheckOutlined />}
            onClick={() => setEditing(false)}
          >
            {t("dashboard.edit.done")}
          </Button>
        </div>
      )}

      {!settings ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : visible.length === 0 ? (
        <div className={styles.emptyAll}>
          <EmptyState
            icon={<LayoutOutlined />}
            title={t("dashboard.emptyAll.title")}
            description={t("dashboard.emptyAll.text")}
            action={
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setGalleryOpen(true)}
              >
                {t("dashboard.edit.add")}
              </Button>
            }
          />
        </div>
      ) : (
        <div className={styles.gridWrap}>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={visible.map((w) => w.def.id)}
              strategy={rectSortingStrategy}
            >
              <div className={styles.grid}>
                {visible.map((w, i) => (
                  <WidgetFrame
                    key={w.def.id}
                    widget={w}
                    span={spans[i]}
                    spanMd={spansMd[i]}
                    period={period}
                    editing={editing}
                    onResize={(size: WidgetSize) => change(w.def.id, { size })}
                    onHide={() => change(w.def.id, { hidden: true })}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <WidgetGallery
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        widgets={layout}
        onToggle={(id, show) => {
          // a widget added back goes to the end, where the user can see it
          const w = layout.find((x) => x.def.id === id);
          if (!w) return;
          save(
            show
              ? [...layout.filter((x) => x.def.id !== id), { ...w, hidden: false }]
              : layout.map((x) => (x.def.id === id ? { ...x, hidden: true } : x)),
          );
        }}
      />
    </div>
  );
}
