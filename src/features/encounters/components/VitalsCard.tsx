import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DownOutlined,
  HeartOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import { toClinicTime } from "@lib/dayjs";
import type { VitalSigns } from "../services/encountersService";
import {
  bmiCategory,
  formatTile,
  TILES,
  tileLevel,
  tileValue,
  UNIT,
  type VitalTile,
} from "../utils/vitals";
import { RecordVitalsModal } from "./RecordVitalsModal";
import styles from "./Vitals.module.css";

const TABLE: VitalTile[] = [
  "bp",
  "heartRate",
  "temperatureC",
  "oxygenSaturation",
  "respiratoryRate",
  "weightKg",
  "heightCm",
  "bmi",
];

// The newest value of each measurement (a later set may only repeat the
// blood pressure) and the change since the set before it
function latestOf(sets: VitalSigns[], tile: VitalTile) {
  const index = sets.findIndex((s) => tileValue(s, tile) !== null);
  if (index === -1) return null;
  const set = sets[index];
  const previous = sets.slice(index + 1).find((s) => tileValue(s, tile) !== null);
  const delta = previous ? tileValue(set, tile)! - tileValue(previous, tile)! : null;
  return { set, delta, fromLatest: index === 0 };
}

// Vital signs of the visit: the latest value per measurement as tiles
// (flagged when outside the normal range) and every set below.
export function VitalsCard({
  encounterId,
  vitals,
  canRecord,
}: {
  encounterId: string;
  vitals: VitalSigns[];
  canRecord: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [recording, setRecording] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const latest = vitals[0];
  const time = (iso: string) => toClinicTime(iso).format("HH:mm");

  return (
    <InfoCard
      hint={<HelpHint id="vitals" />}
      tour="encounter-vitals"
      icon={<HeartOutlined />}
      title={t("encounters.vitals.title")}
      action={
        canRecord && (
          <Button size="small" icon={<PlusOutlined />} onClick={() => setRecording(true)}>
            {t("encounters.vitals.record")}
          </Button>
        )
      }
    >
      {!latest ? (
        <p className={styles.muted}>
          {canRecord ? t("encounters.vitals.noneYet") : t("encounters.vitals.none")}
        </p>
      ) : (
        <>
          <ul className={styles.tiles}>
            {TILES.map((tile) => {
              const found = latestOf(vitals, tile);
              const level = found ? tileLevel(found.set, tile) : null;
              const delta = found?.delta ?? null;
              return (
                <li key={tile} className={styles.tile} data-level={level ?? undefined}>
                  <span className={styles.tileLabel}>
                    {t(`encounters.vitals.tiles.${tile}`)}
                  </span>
                  {found ? (
                    <>
                      <span className={styles.tileValue}>
                        {formatTile(found.set, tile, i18n.language)}
                        <span className={styles.unit}>{UNIT[tile]}</span>
                      </span>
                      <span className={styles.tileMeta}>
                        {level && level !== "normal" && (
                          <span className={styles.flag} data-level={level}>
                            {tile === "bmi"
                              ? t(`encounters.vitals.bmi.${bmiCategory(found.set.bmi)}`)
                              : t(`encounters.vitals.level.${level}`)}
                          </span>
                        )}
                        {tile === "bmi" && level === "normal" && (
                          <span className={styles.flag} data-level="normal">
                            {t("encounters.vitals.bmi.normal")}
                          </span>
                        )}
                        {delta !== null && delta !== 0 && (
                          <span
                            className={styles.delta}
                            title={t("encounters.vitals.sincePrevious")}
                          >
                            {delta > 0 ? (
                              <ArrowUpOutlined aria-label={t("encounters.vitals.up")} />
                            ) : (
                              <ArrowDownOutlined
                                aria-label={t("encounters.vitals.down")}
                              />
                            )}
                            {Math.abs(Math.round(delta * 10) / 10).toLocaleString(
                              i18n.language,
                            )}
                          </span>
                        )}
                        {!found.fromLatest &&
                          time(found.set.recordedAt) !== time(latest.recordedAt) && (
                            <span className={styles.olderAt}>
                              {time(found.set.recordedAt)}
                            </span>
                          )}
                      </span>
                    </>
                  ) : (
                    <span className={styles.tileEmpty}>—</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className={styles.footer}>
            <span className={styles.muted}>
              {t("encounters.vitals.lastBy", {
                time: time(latest.recordedAt),
                name: latest.recordedByName,
              })}
            </span>
            {vitals.length > 1 && (
              <Button
                type="link"
                size="small"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                icon={<DownOutlined rotate={showAll ? 180 : 0} />}
                iconPlacement="end"
              >
                {t("encounters.vitals.allSets", { n: vitals.length })}
              </Button>
            )}
          </div>
          {showAll && vitals.length > 1 && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{t("encounters.vitals.time")}</th>
                    {TABLE.map((tile) => (
                      <th key={tile} scope="col">
                        {t(`encounters.vitals.short.${tile}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vitals.map((set) => (
                    <tr key={set.id}>
                      <th scope="row">
                        <span className={styles.rowTime}>{time(set.recordedAt)}</span>
                        <span className={styles.rowWho}>{set.recordedByName}</span>
                      </th>
                      {TABLE.map((tile) => (
                        <td key={tile} data-level={tileLevel(set, tile) ?? undefined}>
                          {formatTile(set, tile, i18n.language) ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {canRecord && (
        <RecordVitalsModal
          encounterId={encounterId}
          open={recording}
          onClose={() => setRecording(false)}
        />
      )}
    </InfoCard>
  );
}
