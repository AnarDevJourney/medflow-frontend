import { MacCommandOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { useShortcuts } from "../ShortcutsContext";
import { ShortcutKeys, WithShortcut } from "./Kbd";
import styles from "./HeaderSearch.module.css";

// Left of the top bar: looks like a search box, opens the command palette.
// The keycaps teach Ctrl/⌘ K just by being there.
export function HeaderSearch() {
  const { t } = useTranslation();
  const { openPalette } = useShortcuts();
  const can = useCan();
  return (
    <button
      type="button"
      className={styles.trigger}
      onClick={openPalette}
      data-tour="header-search"
    >
      <SearchOutlined className={styles.icon} />
      <span className={styles.text}>
        {t(
          can("patients.read")
            ? "shortcuts.palette.trigger"
            : "shortcuts.palette.triggerNoPatients",
        )}
      </span>
      <ShortcutKeys combo="mod+k" />
    </button>
  );
}

// Top-bar button for the shortcuts window
export function ShortcutsButton() {
  const { t } = useTranslation();
  const { openHelp } = useShortcuts();
  return (
    <Tooltip title={<WithShortcut label={t("shortcuts.title")} combo="?" />}>
      <Button
        type="text"
        icon={<MacCommandOutlined />}
        aria-label={t("shortcuts.title")}
        onClick={openHelp}
      />
    </Tooltip>
  );
}
