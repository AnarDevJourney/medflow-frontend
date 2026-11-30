import { ExperimentOutlined } from "@ant-design/icons";
import { App } from "antd";
import { useTranslation } from "react-i18next";
import { deleteFile } from "@features/files";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { AppModal } from "@components/modal";
import { useLastDefined } from "@hooks/useLastDefined";
import { formatDateTime } from "@lib/dayjs";
import { useLabActions } from "../hooks/useLab";
import type { LabOrder } from "../services/labService";
import { orderTestName } from "../utils";
import { AbnormalTag } from "./LabBadges";
import { LabReportField } from "./LabReportField";
import { LabResultTable } from "./LabResultTable";
import styles from "./Lab.module.css";

// A completed order: the result read-only; the lab (lab.process) can still
// attach, replace or remove the analyser report — it often comes later
export function LabOrderViewModal({
  order: selected,
  onClose,
}: {
  order: LabOrder | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const can = useCan();
  const { resultFile } = useLabActions();
  const order = useLastDefined(selected);
  // the saved answer wins over the list row the modal was opened with
  const current =
    resultFile.data && resultFile.data.id === order?.id ? resultFile.data : order;
  const canAttach = can("lab.process");

  const attach = (fileId: string | null, previous: string | null) => {
    if (!order) return;
    resultFile.mutate(
      { id: order.id, fileId },
      {
        onSuccess: () => {
          void message.success(t(fileId ? "lab.report.attached" : "lab.report.removed"));
          // the replaced file is no longer linked anywhere
          if (previous) void deleteFile(previous).catch(() => undefined);
        },
        onError: (e) => {
          void message.error(errorMessage(e));
          if (fileId) void deleteFile(fileId).catch(() => undefined);
        },
      },
    );
  };
  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      afterClose={() => resultFile.reset()}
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
          <LabResultTable order={order} showReport={false} />
          {current &&
            (canAttach ? (
              <LabReportField
                orderId={current.id}
                fileId={current.resultFileId}
                disabled={resultFile.isPending}
                removing={resultFile.isPending}
                onUploaded={(file) => attach(file.id, current.resultFileId)}
                onRemove={() => attach(null, current.resultFileId)}
              />
            ) : (
              current.resultFileId && (
                <LabReportField
                  orderId={current.id}
                  fileId={current.resultFileId}
                  onUploaded={() => undefined}
                />
              )
            ))}
        </div>
      )}
    </AppModal>
  );
}
