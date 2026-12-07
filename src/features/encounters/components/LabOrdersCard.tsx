import { ExperimentOutlined, PlusOutlined, StopOutlined } from "@ant-design/icons";
import { App, Button, Popconfirm, Tooltip } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import {
  AbnormalTag,
  LabStatusBadge,
  UrgentTag,
} from "@features/lab/components/LabBadges";
import { LabResultTable } from "@features/lab/components/LabResultTable";
import { useLabActions } from "@features/lab/hooks/useLab";
import type { LabOrder } from "@features/lab/services/labService";
import { orderTestName } from "@features/lab/utils";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { formatDateTime, toClinicTime } from "@lib/dayjs";
import { OrderLabModal } from "./OrderLabModal";
import styles from "./LabOrders.module.css";

// Lab tests of the visit (DOC 6.5). The visit's doctor orders them and
// takes back one not yet sampled while the visit is open; nurses do the
// rest on the lab queue, and results appear here (also after closing).
export function LabOrdersCard({
  encounterId,
  orders,
  editable,
  visitOpen,
  myId,
}: {
  encounterId: string;
  orders: LabOrder[];
  editable: boolean;
  visitOpen: boolean;
  myId: string | undefined;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { cancel } = useLabActions();
  const [ordering, setOrdering] = useState(false);
  const active = orders.filter((o) => o.status !== "CANCELLED");
  const pending = active.filter((o) => o.status !== "COMPLETED").length;
  const time = (iso: string) => toClinicTime(iso).format("HH:mm");

  return (
    <InfoCard
      hint={<HelpHint id="labOrders" />}
      tour="encounter-lab"
      icon={<ExperimentOutlined />}
      title={
        <>
          {t("lab.card.title")}
          {active.length > 0 && <span className={styles.count}>{active.length}</span>}
        </>
      }
      action={
        editable && (
          <Button size="small" icon={<PlusOutlined />} onClick={() => setOrdering(true)}>
            {t("lab.card.order")}
          </Button>
        )
      }
    >
      {orders.length === 0 ? (
        <p className={styles.empty}>
          {editable ? t("lab.card.emptyEditable") : t("lab.card.empty")}
        </p>
      ) : (
        <>
          {pending > 0 && (
            <p className={styles.pendingNote}>
              {t("lab.card.pending", { count: pending })}
            </p>
          )}
          <ul className={styles.list}>
            {orders.map((o) => {
              const cancellable =
                visitOpen && o.status === "ORDERED" && o.orderedBy === myId && editable;
              return (
                <li
                  key={o.id}
                  className={styles.item}
                  data-status={o.status}
                  data-abnormal={o.isAbnormal || undefined}
                >
                  <div className={styles.itemHead}>
                    <span className={styles.itemName}>
                      {orderTestName(o, i18n.language)}
                    </span>
                    {o.priority === "URGENT" && o.status !== "COMPLETED" && <UrgentTag />}
                    <LabStatusBadge status={o.status} />
                    {o.status === "COMPLETED" && (
                      <AbnormalTag abnormal={Boolean(o.isAbnormal)} />
                    )}
                    {cancellable && (
                      <Popconfirm
                        title={t("lab.card.cancelConfirm")}
                        okText={t("lab.card.cancel")}
                        okButtonProps={{ danger: true }}
                        cancelText={t("common.close")}
                        onConfirm={() =>
                          cancel.mutate(o.id, {
                            onSuccess: () =>
                              void message.success(t("lab.card.cancelled")),
                            onError: (e) => void message.error(errorMessage(e)),
                          })
                        }
                      >
                        <Tooltip title={t("lab.card.cancel")}>
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<StopOutlined />}
                            loading={cancel.isPending && cancel.variables === o.id}
                            aria-label={t("lab.card.cancelFor", {
                              name: orderTestName(o, i18n.language),
                            })}
                            className={styles.itemAction}
                          />
                        </Tooltip>
                      </Popconfirm>
                    )}
                  </div>
                  <div className={styles.itemMeta}>
                    <span>
                      {t("lab.card.orderedAt", { time: formatDateTime(o.createdAt) })}
                    </span>
                    {o.sampleCollectedAt && (
                      <span>
                        {t("lab.queue.collectedAt", {
                          time: time(o.sampleCollectedAt),
                          name: o.sampleCollectedByName ?? "",
                        })}
                      </span>
                    )}
                    {o.completedAt && (
                      <span>
                        {t("lab.completedBy", {
                          time: formatDateTime(o.completedAt),
                          name: o.completedByName ?? "",
                        })}
                      </span>
                    )}
                  </div>
                  {o.clinicalNotes && o.status !== "COMPLETED" && (
                    <p className={styles.itemNotes}>{o.clinicalNotes}</p>
                  )}
                  {o.status === "COMPLETED" && <LabResultTable order={o} />}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {editable && (
        <OrderLabModal
          encounterId={encounterId}
          taken={active.map((o) => o.testCode)}
          open={ordering}
          onClose={() => setOrdering(false)}
        />
      )}
    </InfoCard>
  );
}
