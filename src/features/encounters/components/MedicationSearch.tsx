import { EditOutlined, HistoryOutlined, SearchOutlined } from "@ant-design/icons";
import { Select, Spin } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrequentMedications, useMedicationSearch } from "../hooks/useEncounters";
import type { Medication } from "../services/encountersService";
import { catalogueName } from "../utils/medications";
import styles from "./Prescriptions.module.css";

const TYPED = "__typed__";
// Free text shorter than this is not offered as a hand-typed drug
const MIN_TYPED = 3;

type Option = {
  value?: string;
  label: string;
  medication?: Medication & { uses?: number };
  disabled?: boolean;
  options?: Option[];
};

// Medication autocomplete. Before typing: the doctor's most prescribed
// drugs. While typing: any name, brand or a close spelling. A drug that is
// not in the catalogue can be typed by hand.
export function MedicationSearch({
  taken,
  onPick,
  onTyped,
  autoFocus,
}: {
  // catalogue ids already in the prescription
  taken: string[];
  onPick: (medication: Medication) => void;
  onTyped: (name: string) => void;
  autoFocus?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const typed = text.trim();
  const results = useMedicationSearch(text, open);
  const frequent = useFrequentMedications(open);

  const toOption = (m: Medication & { uses?: number }): Option => ({
    value: m.id,
    label: catalogueName(m, i18n.language),
    medication: m,
    disabled: taken.includes(m.id),
  });
  const list = typed ? (results.data ?? []) : (frequent.data ?? []);
  const options: Option[] = typed
    ? [
        ...list.map(toOption),
        ...(typed.length >= MIN_TYPED
          ? [
              {
                label: t("encounters.prescriptions.notInList"),
                options: [{ value: TYPED, label: typed }],
              },
            ]
          : []),
      ]
    : list.length > 0
      ? [{ label: t("encounters.prescriptions.frequent"), options: list.map(toOption) }]
      : [];
  const fetching = typed ? results.isFetching : frequent.isFetching;

  return (
    <Select<string, Option>
      value={null}
      showSearch={{ filterOption: false, onSearch: setText, searchValue: text }}
      open={open}
      onOpenChange={setOpen}
      autoFocus={autoFocus}
      onChange={(value, option) => {
        if (value === TYPED) onTyped(typed);
        else if (!Array.isArray(option) && option?.medication) onPick(option.medication);
        setText("");
      }}
      options={options}
      prefix={<SearchOutlined aria-hidden="true" />}
      placeholder={t("encounters.prescriptions.searchPlaceholder")}
      aria-label={t("encounters.prescriptions.searchPlaceholder")}
      optionRender={(option) => {
        const m = option.data.medication;
        if (!m) {
          return (
            <span className={styles.option}>
              <span className={styles.optionIcon}>
                <EditOutlined aria-hidden="true" />
              </span>
              <span className={styles.optionText}>
                <span className={styles.optionTitle}>
                  {t("encounters.prescriptions.addTyped", { text: option.data.label })}
                </span>
                <span className={styles.optionMeta}>
                  {t("encounters.prescriptions.typedHint")}
                </span>
              </span>
            </span>
          );
        }
        const name = catalogueName(m, i18n.language);
        const meta = [
          name !== m.name ? m.name : null,
          m.brandNames.slice(0, 3).join(", ") || null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <span className={styles.option}>
            <span className={styles.optionText}>
              <span className={styles.optionTitle}>
                {name}{" "}
                <span className={styles.optionForm}>
                  {t(`encounters.prescriptions.forms.${m.form}`)}
                  {m.defaultDosage ? ` · ${m.defaultDosage}` : ""}
                </span>
              </span>
              <span className={styles.optionMeta}>
                {option.data.disabled
                  ? t("encounters.prescriptions.alreadyAdded")
                  : m.uses
                    ? t("encounters.prescriptions.usedTimes", { count: m.uses })
                    : meta || t(`encounters.prescriptions.classes.${m.drugClass}`)}
              </span>
            </span>
            {m.uses ? (
              <HistoryOutlined className={styles.optionTrailing} aria-hidden="true" />
            ) : null}
          </span>
        );
      }}
      notFoundContent={
        fetching ? (
          <Spin size="small" />
        ) : (
          <span className={styles.optionMeta}>
            {typed
              ? t("encounters.prescriptions.noMatch")
              : t("encounters.prescriptions.typeToSearch")}
          </span>
        )
      }
      popupMatchSelectWidth
      className={styles.search}
    />
  );
}
