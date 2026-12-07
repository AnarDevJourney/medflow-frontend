import {
  DeleteOutlined,
  EditOutlined,
  ExclamationCircleFilled,
  EyeOutlined,
  SolutionOutlined,
  StarFilled,
  StarOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Popconfirm, Tooltip } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import { OrganExplainModal, organFor, type OrganExplainTarget } from "@features/anatomy";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { isApiError } from "@lib/api/errors";
import { useEncounterActions } from "../hooks/useEncounters";
import { diagnosisText } from "../utils/icd10";
import type { Diagnosis } from "../services/encountersService";
import styles from "./Diagnoses.module.css";
import { EditDiagnosisModal } from "./EditDiagnosisModal";
import { Icd10Search } from "./Icd10Search";

// ICD-10 diagnoses of the visit. The visit's doctor searches and adds them
// (the first becomes primary), picks the primary, refines the wording and
// removes them while the visit is open. Closing needs one primary.
export function DiagnosesCard({
  encounterId,
  diagnoses,
  editable,
}: {
  encounterId: string;
  diagnoses: Diagnosis[];
  editable: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { addDx, updateDx, removeDx } = useEncounterActions();
  const [editing, setEditing] = useState<Diagnosis | null>(null);
  // "show the patient": the organ of a diagnosis in 3D
  const [explaining, setExplaining] = useState<OrganExplainTarget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasPrimary = diagnoses.some((d) => d.type === "PRIMARY");
  // The server's rule (switched-off code, category, uncoded primary) in
  // the viewer's language
  const onError = (e: unknown) => {
    const reason = isApiError(e)
      ? (e.details as { reason?: unknown } | null)?.reason
      : undefined;
    const known =
      typeof reason === "string" && t(`encounters.diagnoses.reasons.${reason}`, "");
    setError(known || errorMessage(e));
  };

  const addUncoded = (text: string) => {
    setError(null);
    addDx.mutate(
      { id: encounterId, description: text },
      {
        onSuccess: () => void message.success(t("encounters.diagnoses.addedUncoded")),
        onError,
      },
    );
  };

  const add = (code: string) => {
    setError(null);
    addDx.mutate(
      { id: encounterId, icd10Code: code },
      {
        onSuccess: (visit) => {
          const added = visit.diagnoses.find((d) => d.icd10Code === code);
          void message.success(
            added?.type === "PRIMARY"
              ? t("encounters.diagnoses.addedPrimary", { code })
              : t("encounters.diagnoses.added", { code }),
          );
        },
        onError,
      },
    );
  };

  const busyId =
    (updateDx.isPending && updateDx.variables?.diagnosisId) ||
    (removeDx.isPending && removeDx.variables?.diagnosisId) ||
    null;

  return (
    <InfoCard
      hint={<HelpHint id="diagnoses" />}
      tour="encounter-diagnoses"
      icon={<SolutionOutlined />}
      title={
        <>
          {t("encounters.diagnoses.title")}
          {diagnoses.length > 0 && (
            <span className={styles.count}>{diagnoses.length}</span>
          )}
        </>
      }
    >
      <div className={styles.body}>
        {editable && (
          <Icd10Search
            taken={diagnoses.flatMap((d) => (d.icd10Code ? [d.icd10Code] : []))}
            onPick={add}
            onUncoded={addUncoded}
            loading={addDx.isPending}
          />
        )}
        {error && (
          <Alert
            type="error"
            showIcon
            title={error}
            closable={{ onClose: () => setError(null) }}
          />
        )}
        {editable && diagnoses.length > 0 && !hasPrimary && (
          <p className={styles.noPrimary} role="status">
            <ExclamationCircleFilled aria-hidden="true" />
            {t("encounters.diagnoses.choosePrimary")}
          </p>
        )}

        {diagnoses.length === 0 ? (
          <p className={styles.empty}>
            {editable
              ? t("encounters.diagnoses.emptyEditable")
              : t("encounters.diagnoses.empty")}
          </p>
        ) : (
          <ul className={styles.list}>
            {diagnoses.map((d) => {
              const primary = d.type === "PRIMARY";
              const busy = busyId === d.id;
              const text = diagnosisText(d, i18n.language);
              const label = d.icd10Code ?? text.main;
              return (
                <li
                  key={d.id}
                  className={styles.item}
                  data-primary={primary || undefined}
                >
                  {d.icd10Code ? (
                    <span className={styles.code}>{d.icd10Code}</span>
                  ) : (
                    <span
                      className={styles.uncodedChip}
                      title={t("encounters.diagnoses.uncodedHint")}
                    >
                      {t("encounters.diagnoses.uncoded")}
                    </span>
                  )}
                  <div className={styles.itemText}>
                    <div className={styles.itemHead}>
                      <span className={styles.description}>{text.main}</span>
                      <span
                        className={styles.typeTag}
                        data-primary={primary || undefined}
                      >
                        {primary
                          ? t("encounters.diagnoses.primary")
                          : t("encounters.diagnoses.secondary")}
                      </span>
                    </div>
                    {text.official && (
                      <span className={styles.icdTitle}>{text.official}</span>
                    )}
                    {d.notes && <p className={styles.notes}>{d.notes}</p>}
                  </div>
                  {(() => {
                    const organ = organFor(d.icd10Code, d.icd10ChapterNo);
                    if (!organ) return null;
                    return (
                      <Tooltip title={t("organs.show")}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EyeOutlined />}
                          className={styles.organButton}
                          aria-label={t("organs.showFor", { code: label })}
                          onClick={() =>
                            setExplaining({ organ, title: text.main, code: d.icd10Code })
                          }
                        />
                      </Tooltip>
                    );
                  })()}
                  {editable && (
                    <div className={styles.actions}>
                      {!primary && d.icd10Code && (
                        <Tooltip title={t("encounters.diagnoses.makePrimary")}>
                          <Button
                            type="text"
                            size="small"
                            icon={<StarOutlined />}
                            loading={busy && updateDx.isPending}
                            disabled={Boolean(busyId)}
                            aria-label={t("encounters.diagnoses.makePrimaryFor", {
                              code: label,
                            })}
                            onClick={() => {
                              setError(null);
                              updateDx.mutate(
                                { id: encounterId, diagnosisId: d.id, type: "PRIMARY" },
                                { onError },
                              );
                            }}
                          />
                        </Tooltip>
                      )}
                      {!primary && !d.icd10Code && (
                        <span className={styles.primaryStar} aria-hidden="true" />
                      )}
                      {primary && (
                        <span className={styles.primaryStar} aria-hidden="true">
                          <StarFilled />
                        </span>
                      )}
                      <Tooltip title={t("encounters.diagnoses.edit")}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          disabled={Boolean(busyId)}
                          aria-label={t("encounters.diagnoses.editFor", {
                            code: label,
                          })}
                          onClick={() => setEditing(d)}
                        />
                      </Tooltip>
                      <Popconfirm
                        title={t("encounters.diagnoses.removeConfirm", {
                          code: label,
                        })}
                        okText={t("encounters.diagnoses.remove")}
                        okButtonProps={{ danger: true }}
                        cancelText={t("common.cancel")}
                        onConfirm={() => {
                          setError(null);
                          removeDx.mutate(
                            { id: encounterId, diagnosisId: d.id },
                            { onError },
                          );
                        }}
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          loading={busy && removeDx.isPending}
                          disabled={Boolean(busyId)}
                          aria-label={t("encounters.diagnoses.removeFor", {
                            code: label,
                          })}
                        />
                      </Popconfirm>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <EditDiagnosisModal
        encounterId={encounterId}
        diagnosis={editing}
        onClose={() => setEditing(null)}
      />
      <OrganExplainModal target={explaining} onClose={() => setExplaining(null)} />
    </InfoCard>
  );
}
