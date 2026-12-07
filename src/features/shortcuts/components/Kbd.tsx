import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { keyLabel } from "../utils/keys";
import styles from "./Kbd.module.css";

// One keycap
export function Kbd({ children, subtle }: { children: ReactNode; subtle?: boolean }) {
  return <kbd className={`${styles.kbd} ${subtle ? styles.subtle : ""}`}>{children}</kbd>;
}

// A whole shortcut as keycaps: "mod+k" → [Ctrl][K], "g p" → [G] then [P]
export function ShortcutKeys({
  combo,
  subtle,
}: {
  combo: string | string[];
  subtle?: boolean;
}) {
  const { t } = useTranslation();
  const combos = Array.isArray(combo) ? combo : [combo];
  return (
    <span className={styles.keys}>
      {combos.map((one, i) => (
        <Fragment key={one}>
          {i > 0 && <span className={styles.sep}>/</span>}
          {one.split(" ").map((step, j) => (
            <Fragment key={step}>
              {j > 0 && <span className={styles.sep}>{t("shortcuts.then")}</span>}
              {step.split("+").map((token) => (
                <Kbd key={token} subtle={subtle}>
                  {keyLabel(token)}
                </Kbd>
              ))}
            </Fragment>
          ))}
        </Fragment>
      ))}
    </span>
  );
}

// Tooltip text with its shortcut: "Register patient  [N]"
export function WithShortcut({ label, combo }: { label: ReactNode; combo: string }) {
  return (
    <span className={styles.withShortcut}>
      {label}
      <ShortcutKeys combo={combo} subtle />
    </span>
  );
}
