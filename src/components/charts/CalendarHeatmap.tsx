import { Tooltip } from "antd";
import dayjs from "@lib/dayjs";
import { SEQ_STEPS, seq } from "./viz";
import styles from "./ChartKit.module.css";

// Activity per day, one column per week (Monday on top) — the days must
// start on a Monday and cover whole weeks
export function CalendarHeatmap({
  days,
  cellLabel,
  weekdayLabels,
  lessLabel,
  moreLabel,
}: {
  days: { date: string; count: number }[];
  cellLabel: (date: string, count: number) => string;
  weekdayLabels: string[]; // 7, Monday first
  lessLabel: string;
  moreLabel: string;
}) {
  const max = Math.max(...days.map((d) => d.count), 0);
  // quantile-free: square-root scale keeps quiet days visible next to peaks
  const step = (v: number) => (max ? Math.sqrt(v / max) : 0);
  const weeks = Math.ceil(days.length / 7);
  return (
    <div>
      <div className={styles.calendar}>
        <div className={styles.calendarDays} aria-hidden>
          <span />
          {weekdayLabels.map((l, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center" }}>
              {i % 2 === 0 ? l : ""}
            </span>
          ))}
        </div>
        <div className={styles.calendarGrid} role="img" aria-label={`${days.length}`}>
          {Array.from({ length: weeks }, (_, w) => {
            const first = days[w * 7];
            const month = dayjs(first.date);
            const showMonth = w === 0 || month.date() <= 7;
            return [
              <span key={`m${w}`} className={styles.calendarMonth}>
                {showMonth ? month.format("MMM") : ""}
              </span>,
              ...days.slice(w * 7, w * 7 + 7).map((d) => (
                <Tooltip
                  key={d.date}
                  title={cellLabel(d.date, d.count)}
                  mouseEnterDelay={0}
                >
                  <span
                    className={styles.calendarCell}
                    style={{ background: seq(step(d.count)) }}
                  />
                </Tooltip>
              )),
            ];
          })}
        </div>
      </div>
      <div className={styles.scale} aria-hidden>
        {lessLabel}
        {SEQ_STEPS.map((s) => (
          <span key={s} className={styles.scaleStep} style={{ background: seq(s) }} />
        ))}
        {moreLabel}
      </div>
    </div>
  );
}
