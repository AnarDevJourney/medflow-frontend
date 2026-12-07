import { BookOutlined } from "@ant-design/icons";
import { Alert, Checkbox, Input, Select, Switch } from "antd";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useDraft } from "@lib/drafts";
import { formatDateTime } from "@lib/dayjs";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useUpdateIcd10 } from "../hooks/useIcd10Catalog";
import type { Icd10Changes, Icd10Code } from "../services/icd10Service";
import styles from "./Icd10EditModal.module.css";

interface Draft {
  isActive: boolean;
  titleAz: string;
  titleRu: string;
  azVerified: boolean;
  ruVerified: boolean;
  synonyms: string[];
}

const draftOf = (c: Icd10Code): Draft => ({
  isActive: c.isActive,
  titleAz: c.titleAz ?? "",
  titleRu: c.titleRu ?? "",
  azVerified: c.titleAzVerified,
  ruVerified: c.titleRuVerified,
  synonyms: c.synonyms,
});

// Only what changed is sent
function changesOf(code: Icd10Code, d: Draft): Icd10Changes {
  const out: Icd10Changes = {};
  if (d.isActive !== code.isActive) out.isActive = d.isActive;
  if ((d.titleAz.trim() || null) !== code.titleAz) out.titleAz = d.titleAz.trim() || null;
  if ((d.titleRu.trim() || null) !== code.titleRu) out.titleRu = d.titleRu.trim() || null;
  // an edited name is checked by the server anyway; the box only matters
  // for confirming (or un-confirming) a name as it is
  if (out.titleAz === undefined && d.azVerified !== code.titleAzVerified) {
    out.titleAzVerified = d.azVerified;
  }
  if (out.titleRu === undefined && d.ruVerified !== code.titleRuVerified) {
    out.titleRuVerified = d.ruVerified;
  }
  const synonyms = d.synonyms.map((s) => s.trim()).filter(Boolean);
  if (JSON.stringify(synonyms) !== JSON.stringify(code.synonyms)) out.synonyms = synonyms;
  return out;
}

// One catalogue entry: local names, the words doctors type for it, and
// whether doctors can pick it. The code and official title stay as issued.
export function Icd10EditModal({
  code,
  onClose,
}: {
  code: Icd10Code | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const update = useUpdateIcd10();
  const [shown, setShown] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const ids = { az: useId(), ru: useId(), syn: useId(), active: useId() };

  if (code && shown !== code.code) {
    setShown(code.code);
    setDraft(draftOf(code));
    update.reset();
  }
  if (!code && shown !== null) setShown(null);

  // Unfinished edits survive a closed tab or modal
  const kept = useDraft({
    key: code ? `icd10:${code.code}` : null,
    enabled: Boolean(code && draft),
    version: code?.updatedAt,
    value: draft,
    isEmpty: (v) => !code || !v || Object.keys(changesOf(code, v)).length === 0,
    onRestore: setDraft,
    onDiscard: () => code && setDraft(draftOf(code)),
  });

  const changes = code && draft ? changesOf(code, draft) : {};
  const dirty = Object.keys(changes).length > 0;
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  const save = () => {
    if (!code) return;
    if (!dirty) return onClose();
    update.mutate(
      { code: code.code, changes },
      {
        onSuccess: () => {
          kept.clear();
          onClose();
        },
      },
    );
  };

  return (
    <AppModal
      open={Boolean(code)}
      onClose={onClose}
      title={code ? `${code.code} · ${code.titleEn}` : ""}
      description={
        code && t(`icd10.chapters.${code.chapterNo}`, { defaultValue: code.chapter })
      }
      icon={<BookOutlined />}
      size="md"
      dirty={dirty}
      draft={kept}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      primaryAction={{ label: t("common.save"), loading: update.isPending }}
    >
      {code && draft && (
        <div className={styles.form}>
          {!code.isLeaf && (
            <Alert type="info" showIcon title={t("icd10.edit.categoryNote")} />
          )}
          <div className={styles.switchRow}>
            <span className={styles.switchText}>
              <label htmlFor={ids.active} className={styles.label}>
                {t("icd10.edit.active")}
              </label>
              <span className={styles.hint}>{t("icd10.edit.activeHint")}</span>
            </span>
            <Switch
              id={ids.active}
              checked={draft.isActive}
              onChange={(value) => set("isActive", value)}
            />
          </div>
          <div className={styles.field}>
            <span className={styles.labelRow}>
              <label htmlFor={ids.az} className={styles.label}>
                {t("icd10.edit.titleAz")}
              </label>
              {draft.titleAz.trim() && (
                <Checkbox
                  checked={draft.azVerified}
                  onChange={(e) => set("azVerified", e.target.checked)}
                  className={styles.verify}
                >
                  {t("icd10.edit.verified")}
                </Checkbox>
              )}
            </span>
            <Input
              id={ids.az}
              value={draft.titleAz}
              onChange={(e) => {
                set("titleAz", e.target.value);
                set("azVerified", true);
              }}
              maxLength={255}
              placeholder={code.titleEn}
            />
            {draft.titleAz.trim() && !draft.azVerified && (
              <span className={styles.auto}>{t("icd10.edit.autoNote")}</span>
            )}
          </div>
          <div className={styles.field}>
            <span className={styles.labelRow}>
              <label htmlFor={ids.ru} className={styles.label}>
                {t("icd10.edit.titleRu")}
              </label>
              {draft.titleRu.trim() && (
                <Checkbox
                  checked={draft.ruVerified}
                  onChange={(e) => set("ruVerified", e.target.checked)}
                  className={styles.verify}
                >
                  {t("icd10.edit.verified")}
                </Checkbox>
              )}
            </span>
            <Input
              id={ids.ru}
              value={draft.titleRu}
              onChange={(e) => {
                set("titleRu", e.target.value);
                set("ruVerified", true);
              }}
              maxLength={255}
              placeholder={code.titleEn}
            />
            {draft.titleRu.trim() && !draft.ruVerified && (
              <span className={styles.auto}>{t("icd10.edit.autoNote")}</span>
            )}
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.syn} className={styles.label}>
              {t("icd10.edit.synonyms")}
            </label>
            <Select
              id={ids.syn}
              mode="tags"
              value={draft.synonyms}
              onChange={(value: string[]) => set("synonyms", value.slice(0, 20))}
              tokenSeparators={[","]}
              open={false}
              suffixIcon={null}
              placeholder={t("icd10.edit.synonymsPlaceholder")}
            />
            <span className={styles.hint}>{t("icd10.edit.synonymsHint")}</span>
          </div>
          {code.updatedAt && (
            <p className={styles.meta}>
              {t("icd10.edit.lastChange", {
                date: formatDateTime(code.updatedAt),
                name: code.updatedByName ?? t("history.system"),
              })}
            </p>
          )}
          {update.error && (
            <Alert type="error" showIcon title={errorMessage(update.error)} />
          )}
        </div>
      )}
    </AppModal>
  );
}
