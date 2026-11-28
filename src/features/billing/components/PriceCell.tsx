import { EditOutlined } from "@ant-design/icons";
import { App, InputNumber } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useCatalogActions } from "../hooks/useCatalog";
import type { CatalogService } from "../services/billingService";
import { decimalSeparator, formatMoney } from "../utils/money";
import styles from "./Billing.module.css";

// The price, editable in place (DOC 9.1 "editable table"): click → number
// field; Enter or leaving it saves, Esc cancels. Without prices.manage it
// is plain text.
export function PriceCell({
  service,
  editable,
}: {
  service: CatalogService;
  editable: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { update } = useCatalogActions();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<number | null>(null);
  const text = formatMoney(service.price, i18n.language);

  if (!editable) return <span className={styles.price}>{text}</span>;

  if (!editing) {
    return (
      <button
        type="button"
        className={styles.priceButton}
        onClick={(e) => {
          e.stopPropagation();
          setValue(Number(service.price));
          setEditing(true);
        }}
        aria-label={t("prices.editPriceFor", { name: service.code })}
        title={t("prices.editPrice")}
      >
        <span className={styles.price}>{text}</span>
        <EditOutlined className={styles.priceIcon} aria-hidden="true" />
      </button>
    );
  }

  const save = () => {
    setEditing(false);
    if (value === null || value.toFixed(2) === Number(service.price).toFixed(2)) return;
    update.mutate(
      { code: service.code, price: value },
      {
        onSuccess: (saved) =>
          void message.success(
            t("prices.priceSaved", {
              code: saved.code,
              price: formatMoney(saved.price, i18n.language),
            }),
          ),
        onError: (e) => void message.error(errorMessage(e)),
      },
    );
  };

  return (
    <span onClick={(e) => e.stopPropagation()} className={styles.priceEdit}>
      <InputNumber
        autoFocus
        size="small"
        value={value}
        min={0}
        max={99999.99}
        precision={2}
        step={0.5}
        inputMode="decimal"
        suffix="₼"
        decimalSeparator={decimalSeparator(i18n.language)}
        onChange={(v) => setValue(v)}
        onPressEnter={save}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            setEditing(false);
          }
        }}
        aria-label={t("prices.editPriceFor", { name: service.code })}
        className={styles.priceInput}
      />
    </span>
  );
}
