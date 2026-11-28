import { ExperimentOutlined, MedicineBoxOutlined, TagOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { ServiceCategory } from "../services/billingService";
import styles from "./Billing.module.css";

const ICON: Record<ServiceCategory, React.ReactNode> = {
  CONSULTATION: <MedicineBoxOutlined />,
  LAB_TEST: <ExperimentOutlined />,
  OTHER: <TagOutlined />,
};

// Neutral tag with an icon (categories are not states — no status colors)
export function CategoryTag({ category }: { category: ServiceCategory }) {
  const { t } = useTranslation();
  return (
    <span className={styles.category}>
      <span aria-hidden="true">{ICON[category]}</span>
      {t(`prices.categories.${category}`)}
    </span>
  );
}
