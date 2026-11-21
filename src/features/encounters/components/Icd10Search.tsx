import { EditOutlined, HistoryOutlined, SearchOutlined } from "@ant-design/icons";
import { Select, Spin } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrequentIcd10, useIcd10Search } from "../hooks/useEncounters";
import type { Icd10Code } from "../services/encountersService";
import { codeName } from "../utils/icd10";
import styles from "./Diagnoses.module.css";

const UNCODED = "__uncoded__";
// Free text shorter than this is not offered as an uncoded diagnosis
const MIN_UNCODED = 3;

// A code, the "add as uncoded" entry, or a group of them
type Option = {
  value?: string;
  label: string;
  code?: Icd10Code & { uses?: number };
  disabled?: boolean;
  options?: Option[];
};

// ICD-10 autocomplete. Before typing: the doctor's most used codes. While
// typing: codes by number, any name or synonym (typos allowed). When
// nothing fits, the text itself can be added as an uncoded diagnosis.
export function Icd10Search({
  taken,
  onPick,
  onUncoded,
  loading,
}: {
  taken: string[];
  onPick: (code: string) => void;
  onUncoded: (text: string) => void;
  loading: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const typed = text.trim();
  const results = useIcd10Search(text, open);
  const frequent = useFrequentIcd10(open);

  const toOption = (c: Icd10Code & { uses?: number }): Option => ({
    value: c.code,
    label: `${c.code} ${codeName(c, i18n.language)}`,
    code: c,
    disabled: taken.includes(c.code),
  });

  const codes = typed ? (results.data ?? []) : (frequent.data ?? []);
  const options: Option[] = typed
    ? [
        ...codes.map(toOption),
        ...(typed.length >= MIN_UNCODED
          ? [
              {
                label: t("encounters.diagnoses.notInList"),
                options: [{ value: UNCODED, label: typed }],
              },
            ]
          : []),
      ]
    : codes.length > 0
      ? [{ label: t("encounters.diagnoses.frequent"), options: codes.map(toOption) }]
      : [];
  const fetching = typed ? results.isFetching : frequent.isFetching;

  return (
    <Select<string, Option>
      value={null}
      showSearch={{ filterOption: false, onSearch: setText, searchValue: text }}
      open={open}
      onOpenChange={setOpen}
      onChange={(value) => {
        if (value === UNCODED) onUncoded(typed);
        else onPick(value);
        setText("");
      }}
      options={options}
      loading={loading}
      disabled={loading}
      prefix={<SearchOutlined aria-hidden="true" />}
      placeholder={t("encounters.diagnoses.searchPlaceholder")}
      aria-label={t("encounters.diagnoses.searchPlaceholder")}
      optionRender={(option) => {
        const code = option.data.code;
        if (!code) {
          return (
            <span className={styles.option}>
              <span className={styles.uncodedChip}>
                <EditOutlined aria-hidden="true" />
              </span>
              <span className={styles.optionText}>
                <span className={styles.optionTitle}>
                  {t("encounters.diagnoses.addUncoded", { text: option.data.label })}
                </span>
                <span className={styles.optionMeta}>
                  {t("encounters.diagnoses.uncodedHint")}
                </span>
              </span>
            </span>
          );
        }
        const name = codeName(code, i18n.language);
        return (
          <span className={styles.option}>
            <span className={styles.code}>{code.code}</span>
            <span className={styles.optionText}>
              <span className={styles.optionTitle}>{name}</span>
              <span className={styles.optionMeta}>
                {option.data.disabled
                  ? t("encounters.diagnoses.alreadyAdded")
                  : code.uses
                    ? t("encounters.diagnoses.usedTimes", { count: code.uses })
                    : name !== code.titleEn
                      ? code.titleEn
                      : t(`icd10.chapters.${code.chapterNo}`, {
                          defaultValue: code.chapter,
                        })}
              </span>
            </span>
            {code.uses ? (
              <HistoryOutlined className={styles.optionIcon} aria-hidden="true" />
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
              ? t("encounters.diagnoses.noMatch")
              : t("encounters.diagnoses.typeToSearch")}
          </span>
        )
      }
      popupMatchSelectWidth
      className={styles.search}
    />
  );
}
