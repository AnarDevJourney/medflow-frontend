import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExperimentOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@components/ui/PageHeader";
import { DepartmentSelect } from "@features/departments/components/DepartmentSelect";
import { useMyStaffProfile } from "@features/staff/hooks/useStaff";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { LabOrderCard } from "../components/LabOrderCard";
import { LabOrderViewModal } from "../components/LabOrderViewModal";
import { ResultModal } from "../components/ResultModal";
import styles from "../components/Lab.module.css";
import { useLabActions, useLabQueue } from "../hooks/useLab";
import type { LabOrder } from "../services/labService";

const ALL = "all";

// /lab-queue — the nurses' board (DOC 6.5): orders waiting for a sample,
// waiting for a result (URGENT first, then oldest) and finished today.
// Shows the nurse's own department first; updates live (lab-queue:updated).
// ?open=<id> (from a notification) scrolls to that order and marks it.
export function LabQueuePage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const profile = useMyStaffProfile();
  const deptParam = params.get("dept");
  // URL wins; otherwise the nurse's department once known
  const department =
    deptParam === ALL
      ? undefined
      : (deptParam ?? profile.data?.department?.id ?? undefined);
  const waitingForProfile = deptParam === null && profile.isLoading;
  const queue = useLabQueue(department, !waitingForProfile);
  const { collect } = useLabActions();
  const [entering, setEntering] = useState<LabOrder | null>(null);
  const [viewing, setViewing] = useState<LabOrder | null>(null);
  const openId = params.get("open");

  // Scroll to the order a notification pointed at, then let the mark fade
  useEffect(() => {
    if (!openId || !queue.data) return;
    const el = document.getElementById(`lab-order-${openId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.dataset.highlight = "true";
    const timer = window.setTimeout(() => delete el.dataset.highlight, 2500);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("open");
        return next;
      },
      { replace: true },
    );
    return () => window.clearTimeout(timer);
  }, [openId, queue.data, setParams]);

  const setDepartment = (value: string | undefined) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("dept", value ?? ALL);
        return next;
      },
      { replace: true },
    );

  const doCollect = (order: LabOrder) =>
    collect.mutate(order.id, {
      onSuccess: () => void message.success(t("lab.queue.collected")),
      onError: (e) =>
        void message.error(
          isApiError(e, "INVALID_STATUS") ? t("lab.queue.alreadyMoved") : errorMessage(e),
        ),
    });

  const columns: {
    key: string;
    title: string;
    hint: string;
    icon: React.ReactNode;
    orders: LabOrder[];
    empty: string;
  }[] = [
    {
      key: "ordered",
      title: t("lab.queue.columns.ordered"),
      hint: t("lab.queue.columns.orderedHint"),
      icon: <ClockCircleOutlined />,
      orders: queue.data?.ordered ?? [],
      empty: t("lab.queue.empty.ordered"),
    },
    {
      key: "collected",
      title: t("lab.queue.columns.collected"),
      hint: t("lab.queue.columns.collectedHint"),
      icon: <ExperimentOutlined />,
      orders: queue.data?.collected ?? [],
      empty: t("lab.queue.empty.collected"),
    },
    {
      key: "done",
      title: t("lab.queue.columns.done"),
      hint: t("lab.queue.columns.doneHint"),
      icon: <CheckCircleOutlined />,
      orders: queue.data?.completedToday ?? [],
      empty: t("lab.queue.empty.done"),
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title={t("lab.queue.title")}
        subtitle={t("lab.queue.subtitle")}
        actions={
          <div className={styles.toolbar} data-tour="lab-department">
            <DepartmentSelect
              value={department ?? null}
              onChange={(v) => setDepartment(v ?? undefined)}
              allowClear
              placeholder={t("lab.queue.allDepartments")}
              className={styles.deptSelect}
              aria-label={t("lab.queue.department")}
              showSearch={{ optionFilterProp: "search" }}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => void queue.refetch()}
              loading={queue.isFetching && !queue.isLoading}
              aria-label={t("common.retry")}
            />
          </div>
        }
      />

      {queue.error && (
        <Alert
          type="error"
          showIcon
          title={errorMessage(queue.error)}
          action={
            <Button size="small" onClick={() => void queue.refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      )}

      <div className={styles.board}>
        {columns.map((col) => (
          <section
            key={col.key}
            className={styles.column}
            aria-labelledby={`col-${col.key}`}
          >
            <header className={styles.columnHead} data-column={col.key}>
              <span className={styles.columnIcon} aria-hidden="true">
                {col.icon}
              </span>
              <div className={styles.columnText}>
                <h2 id={`col-${col.key}`} className={styles.columnTitle}>
                  {col.title}
                </h2>
                <span className={styles.columnHint}>{col.hint}</span>
              </div>
              <span className={styles.columnCount}>{col.orders.length}</span>
            </header>
            <div className={styles.columnBody}>
              {queue.isLoading || waitingForProfile ? (
                <Skeleton active paragraph={{ rows: 3 }} />
              ) : col.orders.length === 0 ? (
                <p className={styles.columnEmpty}>{col.empty}</p>
              ) : (
                col.orders.map((order) => (
                  <LabOrderCard
                    key={order.id}
                    order={order}
                    busy={collect.isPending && collect.variables === order.id}
                    onCollect={() => doCollect(order)}
                    onResult={() => setEntering(order)}
                    onView={() => setViewing(order)}
                  />
                ))
              )}
            </div>
          </section>
        ))}
      </div>

      <ResultModal order={entering} onClose={() => setEntering(null)} />
      <LabOrderViewModal order={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
