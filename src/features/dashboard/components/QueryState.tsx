import { BarChartOutlined } from "@ant-design/icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { Alert, Button, Skeleton } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@components/ui/EmptyState";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import styles from "./Dashboard.module.css";

// Loading (a skeleton shaped like a chart), error (with retry) and empty
// states for one widget; children render the data
export function QueryState<T>({
  query,
  isEmpty,
  emptyText,
  children,
}: {
  query: UseQueryResult<T>;
  isEmpty?: (data: T) => boolean;
  emptyText?: string;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  if (query.error && !query.data) {
    return (
      <Alert
        type="error"
        showIcon
        title={errorMessage(query.error)}
        action={
          <Button size="small" onClick={() => void query.refetch()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }
  if (!query.data) {
    return (
      <div className={styles.skeleton} aria-busy="true">
        <Skeleton.Node active className={styles.skeletonChart}>
          <span />
        </Skeleton.Node>
        <Skeleton active title={false} paragraph={{ rows: 2 }} />
      </div>
    );
  }
  if (isEmpty?.(query.data)) {
    return (
      <EmptyState
        compact
        icon={<BarChartOutlined />}
        title={t("dashboard.empty.title")}
        description={emptyText ?? t("dashboard.empty.text")}
      />
    );
  }
  return <>{children(query.data)}</>;
}
