import { CloseOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useShortcuts } from "../ShortcutsContext";
import { isTipSeen, markTipSeen, TIP_EVENT } from "../utils/tip";
import { ShortcutKeys } from "./Kbd";
import styles from "./ShortcutsTip.module.css";

// A small card in the corner, once per browser: tells the user the app can
// be driven by the keyboard. Gone for good after "Got it", or as soon as
// they open the palette / the shortcuts window themselves.
export function ShortcutsTip() {
  const { t } = useTranslation();
  const { openHelp } = useShortcuts();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isTipSeen()) return;
    const timer = setTimeout(() => setVisible(!isTipSeen()), 2500);
    const hide = () => setVisible(false);
    window.addEventListener(TIP_EVENT, hide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(TIP_EVENT, hide);
    };
  }, []);

  if (!visible) return null;
  return (
    <aside className={styles.tip} role="status" aria-label={t("shortcuts.tip.title")}>
      <span className={styles.iconTile}>
        <ThunderboltOutlined />
      </span>
      <div className={styles.body}>
        <strong className={styles.title}>{t("shortcuts.tip.title")}</strong>
        <p className={styles.text}>
          <Trans
            i18nKey="shortcuts.tip.text"
            components={{
              palette: <ShortcutKeys combo="mod+k" />,
              help: <ShortcutKeys combo="?" />,
            }}
          />
        </p>
        <div className={styles.actions}>
          <Button size="small" type="primary" onClick={openHelp}>
            {t("shortcuts.tip.show")}
          </Button>
          <Button size="small" type="text" onClick={markTipSeen}>
            {t("shortcuts.tip.dismiss")}
          </Button>
        </div>
      </div>
      <Button
        type="text"
        size="small"
        className={styles.close}
        icon={<CloseOutlined />}
        aria-label={t("shortcuts.tip.dismiss")}
        onClick={markTipSeen}
      />
    </aside>
  );
}
