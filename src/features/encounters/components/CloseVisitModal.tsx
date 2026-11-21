import {
  CheckCircleFilled,
  CloseCircleFilled,
  InfoCircleFilled,
  LockOutlined,
} from "@ant-design/icons";
import { Alert } from "antd";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import styles from "./Encounter.module.css";

// Closing makes the visit read-only and completes the appointment. The
// checklist mirrors the backend rules; the server still has the last word
// (its reason is shown if it refuses).
export function CloseVisitModal({
  open,
  onClose,
  onConfirm,
  closing,
  hasComplaint,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  closing: boolean;
  hasComplaint: boolean;
  error: string | null;
}) {
  const { t } = useTranslation();
  const item = (ok: boolean, label: string) => (
    <li className={styles.checkItem} data-ok={ok || undefined}>
      {ok ? (
        <CheckCircleFilled aria-hidden="true" />
      ) : (
        <CloseCircleFilled aria-hidden="true" />
      )}
      <span className={styles.checkLabel}>{label}</span>
      <span className="sr-only">
        {ok ? t("encounters.close.done") : t("encounters.close.missing")}
      </span>
    </li>
  );

  return (
    <AppModal
      open={open}
      onClose={onClose}
      title={t("encounters.close.title")}
      description={t("encounters.close.description")}
      icon={<LockOutlined />}
      tone="warning"
      primaryAction={{
        label: t("encounters.close.confirm"),
        icon: <LockOutlined />,
        onClick: onConfirm,
        loading: closing,
        disabled: !hasComplaint,
      }}
    >
      <ul className={styles.checklist}>
        {item(hasComplaint, t("encounters.close.needComplaint"))}
        <li className={styles.checkItem} data-ok="pending">
          <InfoCircleFilled aria-hidden="true" />
          <span className={styles.checkLabel}>{t("encounters.close.needDiagnosis")}</span>
        </li>
      </ul>
      {error && (
        <Alert type="error" showIcon title={error} className={styles.closeError} />
      )}
    </AppModal>
  );
}
