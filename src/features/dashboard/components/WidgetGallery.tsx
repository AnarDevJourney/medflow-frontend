import { CheckOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Segmented } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { SearchInput } from "@components/ui/SearchInput";
import { MODULES } from "../widgets/registry";
import { widgetText } from "../widgets/text";
import type { PlacedWidget, WidgetModule } from "../widgets/types";
import styles from "./Dashboard.module.css";

// Every widget the user may see, grouped by module: add (show) or remove
// (hide) with one click. New ones land at the end of the grid.
export function WidgetGallery({
  open,
  onClose,
  widgets,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  widgets: PlacedWidget[];
  onToggle: (id: string, show: boolean) => void;
}) {
  const { t } = useTranslation();
  const [module, setModule] = useState<WidgetModule | "all">("all");
  const [search, setSearch] = useState("");
  const present = MODULES.filter((m) => widgets.some((w) => w.def.module === m));
  const shown = widgets.filter((w) => !w.hidden).length;
  const query = search.toLocaleLowerCase();

  return (
    <AppModal
      open={open}
      onClose={onClose}
      size="xl"
      icon={<PlusOutlined />}
      title={t("dashboard.gallery.title")}
      description={t("dashboard.gallery.description", { shown, total: widgets.length })}
      cancelText={t("common.close")}
      maskClosable
    >
      <div className={styles.galleryTools}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("dashboard.gallery.search")}
        />
        <Segmented
          value={module}
          onChange={(v) => setModule(v as WidgetModule | "all")}
          options={[
            { value: "all", label: t("dashboard.gallery.all") },
            ...present.map((m) => ({ value: m, label: t(`dashboard.modules.${m}`) })),
          ]}
        />
      </div>
      {present
        .filter((m) => module === "all" || m === module)
        .map((m) => {
          const items = widgets.filter((w) => {
            if (w.def.module !== m) return false;
            if (!query) return true;
            const text = widgetText(t, w.def.id);
            return `${text.title} ${text.desc}`.toLocaleLowerCase().includes(query);
          });
          if (items.length === 0) return null;
          return (
            <section key={m} className={styles.galleryGroup}>
              <h3 className={styles.galleryGroupTitle}>{t(`dashboard.modules.${m}`)}</h3>
              <div className={styles.galleryGrid}>
                {items.map((w) => {
                  const text = widgetText(t, w.def.id);
                  const on = !w.hidden;
                  return (
                    <div
                      key={w.def.id}
                      className={[styles.galleryItem, on && styles.galleryItemOn]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className={styles.widgetIcon} aria-hidden>
                        {w.def.icon}
                      </span>
                      <div className={styles.galleryText}>
                        <span className={styles.galleryName}>{text.title}</span>
                        <span className={styles.galleryDesc}>{text.desc}</span>
                        <div className={styles.galleryMeta}>
                          <span className={styles.kindTag}>
                            {t(`dashboard.kinds.${w.def.kind}`)}
                          </span>
                          <Button
                            size="small"
                            type={on ? "default" : "primary"}
                            icon={on ? <CheckOutlined /> : <PlusOutlined />}
                            onClick={() => onToggle(w.def.id, !on)}
                            aria-pressed={on}
                          >
                            {on
                              ? t("dashboard.gallery.added")
                              : t("dashboard.gallery.add")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
    </AppModal>
  );
}
