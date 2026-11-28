import { CheckOutlined, EditOutlined, EyeOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslation } from "react-i18next";
import { fromNow, toClinicTime } from "@lib/dayjs";
import type { LabOrder } from "../services/labService";
import { orderTestName } from "../utils";
import { AbnormalTag, UrgentTag } from "./LabBadges";
import styles from "./Lab.module.css";

// One order on the lab queue board; the button moves it to the next step
export function LabOrderCard({
  order,
  busy,
  onCollect,
  onResult,
  onView,
}: {
  order: LabOrder;
  busy: boolean;
  onCollect: () => void;
  onResult: () => void;
  onView: () => void;
}) {
  const { t, i18n } = useTranslation();
  const urgent = order.priority === "URGENT";
  const time = (iso: string) => toClinicTime(iso).format("HH:mm");

  return (
    <article
      id={`lab-order-${order.id}`}
      className={styles.card}
      data-urgent={urgent || undefined}
      data-abnormal={order.isAbnormal || undefined}
    >
      <header className={styles.cardHead}>
        <h3 className={styles.cardTest}>{orderTestName(order, i18n.language)}</h3>
        {urgent && <UrgentTag />}
      </header>
      <div className={styles.cardPatient}>
        <span className={styles.cardName}>{order.patientName}</span>
        <span className={styles.mrn}>{order.patientMrn}</span>
      </div>
      <div className={styles.cardMeta}>
        {order.sampleType && (
          <span className={styles.sample}>{t(`lab.sample.${order.sampleType}`)}</span>
        )}
        <span>{order.orderedByName}</span>
        <span aria-hidden="true">·</span>
        {order.status === "ORDERED" && (
          <span title={time(order.createdAt)}>{fromNow(order.createdAt)}</span>
        )}
        {order.status === "SAMPLE_COLLECTED" && order.sampleCollectedAt && (
          <span>
            {t("lab.queue.collectedAt", {
              time: time(order.sampleCollectedAt),
              name: order.sampleCollectedByName ?? "",
            })}
          </span>
        )}
        {order.status === "COMPLETED" && order.completedAt && (
          <span>{t("lab.queue.doneAt", { time: time(order.completedAt) })}</span>
        )}
      </div>
      {order.clinicalNotes && <p className={styles.cardNotes}>{order.clinicalNotes}</p>}
      <footer className={styles.cardFoot}>
        {order.status === "ORDERED" && (
          <Button
            size="small"
            icon={<CheckOutlined />}
            loading={busy}
            onClick={onCollect}
          >
            {t("lab.queue.collect")}
          </Button>
        )}
        {order.status === "SAMPLE_COLLECTED" && (
          <Button size="small" type="primary" icon={<EditOutlined />} onClick={onResult}>
            {t("lab.queue.enterResult")}
          </Button>
        )}
        {order.status === "COMPLETED" && (
          <>
            <AbnormalTag abnormal={Boolean(order.isAbnormal)} />
            <Button size="small" type="text" icon={<EyeOutlined />} onClick={onView}>
              {t("lab.queue.view")}
            </Button>
          </>
        )}
      </footer>
    </article>
  );
}
