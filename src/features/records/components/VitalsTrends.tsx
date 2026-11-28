import { useTranslation } from "react-i18next";
import { toClinicTime } from "@lib/dayjs";
import type { VitalPoint } from "../services/recordsService";
import { TrendChart, type TrendPoint } from "./TrendChart";
import styles from "./Records.module.css";

// Two-series colors validated (dataviz validator, light + dark surfaces):
// --trend-1 / --trend-2 in Records.module.css
const SYS = "var(--trend-1)";
const DIA = "var(--trend-2)";

type Key = keyof Pick<
  VitalPoint,
  | "systolicBp"
  | "diastolicBp"
  | "heartRate"
  | "weightKg"
  | "oxygenSaturation"
  | "temperatureC"
>;

// Vital signs over the visits, one small chart per measure (each its own
// scale — never two measures on one axis); charts without data are left out
export function VitalsTrends({ points }: { points: VitalPoint[] }) {
  const { t } = useTranslation();
  const series = (keys: Key[]): TrendPoint[] =>
    points
      .filter((p) => keys.some((k) => p[k] !== null))
      .map((p) => {
        const at = toClinicTime(p.recordedAt);
        const point: TrendPoint = {
          label: at.format("DD.MM.YY"),
          full: at.format("DD MMM YYYY, HH:mm"),
          bmi: p.bmi,
        };
        for (const k of keys) point[k] = p[k];
        return point;
      });

  const bp = series(["systolicBp", "diastolicBp"]);
  const hr = series(["heartRate"]);
  const weight = series(["weightKg"]);
  const spo2 = series(["oxygenSaturation"]);
  const temp = series(["temperatureC"]);
  if (points.length === 0) {
    return <p className={styles.muted}>{t("records.vitals.none")}</p>;
  }

  return (
    <div className={styles.trendGrid}>
      {bp.length > 0 && (
        <TrendChart
          title={t("records.vitals.bp")}
          unit="mmHg"
          data={bp}
          series={[
            {
              key: "systolicBp",
              label: t("encounters.vitals.fields.systolicBp"),
              short: t("records.vitals.sysShort"),
              color: SYS,
            },
            {
              key: "diastolicBp",
              label: t("encounters.vitals.fields.diastolicBp"),
              short: t("records.vitals.diaShort"),
              color: DIA,
            },
          ]}
        />
      )}
      {hr.length > 0 && (
        <TrendChart
          title={t("encounters.vitals.fields.heartRate")}
          unit="/min"
          data={hr}
          band={[60, 100]}
          series={[
            {
              key: "heartRate",
              label: t("encounters.vitals.fields.heartRate"),
              color: SYS,
            },
          ]}
        />
      )}
      {weight.length > 0 && (
        <TrendChart
          title={t("encounters.vitals.fields.weightKg")}
          unit="kg"
          data={weight}
          decimals={1}
          series={[
            {
              key: "weightKg",
              label: t("encounters.vitals.fields.weightKg"),
              color: SYS,
            },
          ]}
          extra={(p) =>
            typeof p.bmi === "number"
              ? `${t("encounters.vitals.fields.bmi")}: ${p.bmi.toLocaleString()}`
              : null
          }
        />
      )}
      {spo2.length > 0 && (
        <TrendChart
          title={t("encounters.vitals.fields.oxygenSaturation")}
          unit="%"
          data={spo2}
          band={[95, 100]}
          series={[
            {
              key: "oxygenSaturation",
              label: t("encounters.vitals.fields.oxygenSaturation"),
              color: SYS,
            },
          ]}
        />
      )}
      {temp.length > 0 && (
        <TrendChart
          title={t("encounters.vitals.fields.temperatureC")}
          unit="°C"
          data={temp}
          decimals={1}
          band={[36.1, 37.2]}
          series={[
            {
              key: "temperatureC",
              label: t("encounters.vitals.fields.temperatureC"),
              color: SYS,
            },
          ]}
        />
      )}
    </div>
  );
}
