import { MacCommandOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { NAV_ITEMS } from "@components/layout/navigation";
import { AppModal } from "@components/modal";
import { useCan } from "@features/permissions/hooks/usePermissions";
import {
  GENERAL_SHORTCUTS,
  NAV_SHORTCUTS,
  PAGE_SHORTCUTS,
  PALETTE_SHORTCUTS,
  type ShortcutGroup,
} from "../catalog";
import { ShortcutKeys } from "./Kbd";
import styles from "./ShortcutsModal.module.css";

const navByKey = new Map(NAV_ITEMS.map((item) => [item.key, item]));

// "?" — every shortcut on one screen. "Go to" lists only pages this user
// can open.
export function ShortcutsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const can = useCan();

  const navEntries = NAV_SHORTCUTS.flatMap(({ navKey, combo }) => {
    const item = navByKey.get(navKey);
    return item && can(item.permission) ? [{ combo, label: t(item.labelKey) }] : [];
  });

  const group = ({ titleKey, entries }: ShortcutGroup) => (
    <Section
      key={titleKey}
      title={t(titleKey)}
      rows={entries.map((e) => ({ combo: e.combo, label: t(e.labelKey) }))}
    />
  );

  return (
    <AppModal
      open={open}
      onClose={onClose}
      title={t("shortcuts.title")}
      description={t("shortcuts.description")}
      icon={<MacCommandOutlined />}
      size="lg"
      footer={null}
      maskClosable
    >
      <div className={styles.grid}>
        <div className={styles.column}>
          {group(GENERAL_SHORTCUTS)}
          {group(PALETTE_SHORTCUTS)}
        </div>
        <div className={styles.column}>
          <Section title={t("shortcuts.groups.goTo")} rows={navEntries} />
          {group(PAGE_SHORTCUTS)}
        </div>
      </div>
      <p className={styles.note}>{t("shortcuts.note")}</p>
    </AppModal>
  );
}

function Section({
  title,
  rows,
}: {
  title: string;
  rows: { combo: string | string[]; label: string }[];
}) {
  if (rows.length === 0) return null;
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      <dl className={styles.rows}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <dt className={styles.label}>{row.label}</dt>
            <dd className={styles.keys}>
              <ShortcutKeys combo={row.combo} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
