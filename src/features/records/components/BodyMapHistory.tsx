import { HistoryOutlined, RightOutlined } from "@ant-design/icons";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import {
  BodyMapView,
  findingColor,
  findingSummary,
  placeName,
  type BodyPin,
} from "@features/anatomy";
import { toClinicTime } from "@lib/dayjs";
import { encounterPath } from "@router/paths";
import type { BodyMapGroup } from "../services/recordsService";
import styles from "./BodyMapHistory.module.css";

const groupKey = (g: Pick<BodyMapGroup, "region" | "side">) => `${g.region}:${g.side}`;

// The patient's body map over every visit (3D phase, medical history tab):
// one pin per place (its latest mark), places seen in several visits
// flagged "recurring"; a place opens its marks visit by visit.
export function BodyMapHistory({ groups }: { groups: BodyMapGroup[] }) {
  const { t } = useTranslation();
  const from = useLocation().pathname + useLocation().search;
  const [selected, setSelected] = useState<string | null>(
    groups.length > 0 ? groupKey(groups[0]) : null,
  );
  const [hovered, setHovered] = useState<string | null>(null);

  const pins: BodyPin[] = useMemo(
    () =>
      groups.map((g) => {
        const latest = g.findings[0];
        const key = groupKey(g);
        return {
          id: key,
          place: { region: g.region, side: g.side, surface: latest.surface },
          point: latest.point,
          type: latest.findingType,
          severity: latest.severity,
          selected: key === selected || key === hovered,
        };
      }),
    [groups, selected, hovered],
  );

  if (groups.length === 0) {
    return <p className={styles.muted}>{t("bodyMap.historyEmpty")}</p>;
  }

  const open = groups.find((g) => groupKey(g) === selected) ?? null;

  return (
    <div className={styles.layout}>
      <BodyMapView pins={pins} onPinClick={setSelected} height={460} />
      <div className={styles.side}>
        <ul className={styles.places}>
          {groups.map((g) => {
            const key = groupKey(g);
            const latest = g.findings[0];
            return (
              <li key={key}>
                <button
                  type="button"
                  className={`${styles.place} ${key === selected ? styles.placeSelected : ""}`}
                  aria-expanded={key === selected}
                  onClick={() => setSelected(key === selected ? null : key)}
                  onMouseEnter={() => setHovered(key)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <span
                    className={styles.dot}
                    style={{ background: findingColor(latest.findingType) }}
                    aria-hidden="true"
                  />
                  <span className={styles.placeText}>
                    <span className={styles.placeName}>
                      {placeName(t, g)}
                      {g.visitCount > 1 && (
                        <span className={styles.recurring}>{t("bodyMap.recurring")}</span>
                      )}
                    </span>
                    <span className={styles.placeMeta}>
                      {t("bodyMap.visits", { count: g.visitCount })} ·{" "}
                      {t("bodyMap.lastSeen", {
                        date: toClinicTime(g.lastSeenAt).format("DD MMM YYYY"),
                      })}
                    </span>
                  </span>
                  <RightOutlined
                    className={`${styles.chevron} ${key === selected ? styles.chevronOpen : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {key === selected && open && (
                  <ol className={styles.timeline}>
                    {open.findings.map((f) => (
                      <li key={f.id} className={styles.mark}>
                        <span
                          className={styles.markDot}
                          style={{ background: findingColor(f.findingType) }}
                          aria-hidden="true"
                        />
                        <div className={styles.markBody}>
                          <div className={styles.markHead}>
                            <strong>{toClinicTime(f.encounterStartedAt).format("DD MMM YYYY")}</strong>
                            <span className={styles.muted}>
                              {t(`anatomy.surfaceLabels.${f.surface}`)}
                            </span>
                          </div>
                          <span>{findingSummary(t, f)}</span>
                          {f.note && <span className={styles.note}>{f.note}</span>}
                          <Link
                            to={encounterPath(f.encounterId)}
                            state={{ from }}
                            className={styles.visitLink}
                          >
                            <HistoryOutlined aria-hidden="true" /> {f.doctorName} · {f.departmentName}
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
