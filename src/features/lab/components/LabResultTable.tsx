import { ArrowDownOutlined, ArrowUpOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { AttachedFile } from "@features/files";
import type { LabOrder } from "../services/labService";
import { parameterName, rangeText } from "../utils";
import styles from "./Lab.module.css";

// The values of a completed order: out-of-range ones marked with an arrow
// and the word (screen readers, print), the range they were judged by
export function LabResultTable({
  order,
  showReport = true,
}: {
  order: LabOrder;
  // the analyser report chip (off where the caller manages it itself)
  showReport?: boolean;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className={styles.result}>
      {order.results.length > 0 && (
        <table className={styles.resultTable}>
          <thead>
            <tr>
              <th scope="col">{t("lab.result.parameter")}</th>
              <th scope="col" className={styles.num}>
                {t("lab.result.value")}
              </th>
              <th scope="col">{t("lab.result.unit")}</th>
              <th scope="col" className={styles.num}>
                {t("lab.result.range")}
              </th>
            </tr>
          </thead>
          <tbody>
            {order.results.map((r) => (
              <tr key={r.parameterCode} data-flag={r.flag ?? undefined}>
                <th scope="row">
                  <span className={styles.paramName}>
                    {parameterName(r, i18n.language)}
                  </span>
                  {parameterName(r, i18n.language).toUpperCase() !== r.parameterCode && (
                    <span className={styles.paramCode}>{r.parameterCode}</span>
                  )}
                </th>
                <td className={styles.num}>
                  <span className={styles.value}>
                    {r.flag === "HIGH" && <ArrowUpOutlined aria-hidden="true" />}
                    {r.flag === "LOW" && <ArrowDownOutlined aria-hidden="true" />}
                    {r.value.toFixed(r.decimals)}
                  </span>
                  {r.flag && <span className="sr-only"> {t(`lab.flag.${r.flag}`)}</span>}
                </td>
                <td className={styles.unit}>{r.unit}</td>
                <td className={`${styles.num} ${styles.range}`}>
                  {rangeText(r.refLow, r.refHigh, r.decimals)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {order.resultSummary && <p className={styles.summary}>{order.resultSummary}</p>}
      {showReport && order.resultFileId && (
        <AttachedFile fileId={order.resultFileId} label={t("lab.report.title")} />
      )}
    </div>
  );
}
