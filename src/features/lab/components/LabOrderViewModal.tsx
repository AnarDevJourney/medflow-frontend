import { ExperimentOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useLastDefined } from "@hooks/useLastDefined";
import { formatDateTime } from "@lib/dayjs";
import type { LabOrder } from "../services/labService";
import { orderTestName } from "../utils";
import { AbnormalTag } from "./LabBadges";
import { LabResultTable } from "./LabResultTable";
import styles from "./Lab.module.css";

// A completed order, read-only
export function LabOrderViewModal({
  order: selected,
  onClose,
}: {
  order: LabOrder | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const order = useLastDefined(selected);
  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      title={order ? orderTestName(order, i18n.language) : ""}
      description={order ? `${order.patientName} (${order.patientMrn})` : undefined}
      icon={<ExperimentOutlined />}
      size="md"
      cancelText={t("common.close")}
    >
      {order && (
        <div className={styles.form}>
          <div className={styles.viewMeta}>
            <AbnormalTag abnormal={Boolean(order.isAbnormal)} />
            {order.completedAt && (
              <span>
                {t("lab.completedBy", {
                  time: formatDateTime(order.completedAt),
                  name: order.completedByName ?? "",
                })}
              </span>
            )}
          </div>
          <LabResultTable order={order} />
        </div>
      )}
    </AppModal>
  );
}
