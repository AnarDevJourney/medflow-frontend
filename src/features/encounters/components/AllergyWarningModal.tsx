import { WarningFilled } from "@ant-design/icons";
import { Checkbox } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import type { AllergyMatch } from "../services/encountersService";
import styles from "./Prescriptions.module.css";
import { HelpHint } from "@features/help";

// DOC 6.4: the server found a drug the patient is allergic to. Nothing was
// saved. The doctor goes back to change the prescription, or ticks that
// they know the risk and saves it anyway (kept on the prescription).
export function AllergyWarningModal({
  matches,
  sending,
  onBack,
  onConfirm,
  nameOf = (name) => name,
}: {
  // null = closed
  matches: AllergyMatch[] | null;
  sending: boolean;
  onBack: () => void;
  onConfirm: () => void;
  // the drug's name in the viewer's language
  nameOf?: (medicationName: string) => string;
}) {
  const { t } = useTranslation();
  const [aware, setAware] = useState(false);
  const list = matches ?? [];

  return (
    <AppModal
      open={matches !== null}
      onClose={onBack}
      afterClose={() => setAware(false)}
      title={
        <>
          {t("encounters.prescriptions.warning.title")}
          <HelpHint id="allergyWarning" />
        </>
      }
      description={t("encounters.prescriptions.warning.description")}
      icon={<WarningFilled />}
      tone="danger"
      size="md"
      cancelText={t("encounters.prescriptions.warning.back")}
      primaryAction={{
        label: t("encounters.prescriptions.warning.confirm"),
        danger: true,
        disabled: !aware,
        loading: sending,
        onClick: onConfirm,
      }}
    >
      <div className={styles.warning}>
        <ul className={styles.matches}>
          {list.map((m) => (
            <li
              key={`${m.medication}|${m.allergen}`}
              className={styles.match}
              data-severity={m.severity}
            >
              <div className={styles.matchHead}>
                <span className={styles.matchDrug}>{nameOf(m.medication)}</span>
                <span className={styles.matchArrow} aria-hidden="true">
                  →
                </span>
                <span className={styles.matchAllergen}>{m.allergen}</span>
                <span className={styles.matchSeverity} data-severity={m.severity}>
                  {t(`clinical.severity.${m.severity}`)}
                </span>
              </div>
              <p className={styles.matchWhy}>
                {m.reason === "GROUP" && m.group
                  ? t("encounters.prescriptions.warning.group", {
                      group: t(`encounters.prescriptions.groups.${m.group}`, {
                        defaultValue: m.group,
                      }),
                    })
                  : t("encounters.prescriptions.warning.name")}
                {m.reaction &&
                  ` · ${t("encounters.prescriptions.warning.reaction", { reaction: m.reaction })}`}
              </p>
            </li>
          ))}
        </ul>
        <Checkbox checked={aware} onChange={(e) => setAware(e.target.checked)}>
          {t("encounters.prescriptions.warning.aware")}
        </Checkbox>
      </div>
    </AppModal>
  );
}
