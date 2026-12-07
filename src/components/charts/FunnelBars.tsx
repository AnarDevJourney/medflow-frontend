import { Fragment, type ReactNode } from "react";
import styles from "./ChartKit.module.css";

// Steps of a process, each bar as wide as its share of the first step,
// with the conversion from the step before printed between them
export function FunnelBars({
  steps,
  dropLabel,
}: {
  steps: { key: string; label: ReactNode; value: number }[];
  dropLabel: (percentOfPrevious: number) => string;
}) {
  const first = steps[0]?.value || 1;
  return (
    <div className={styles.funnel}>
      {steps.map((s, i) => {
        const prev = steps[i - 1]?.value;
        return (
          <Fragment key={s.key}>
            {i > 0 && (
              <span className={styles.funnelDrop}>
                ↓ {dropLabel(prev ? Math.round((s.value / prev) * 1000) / 10 : 0)}
              </span>
            )}
            <div className={styles.funnelStep}>
              <span className={styles.funnelLabel}>{s.label}</span>
              <div className={styles.funnelTrack}>
                <span
                  className={styles.funnelBar}
                  style={{
                    width: `${Math.max(8, (s.value / first) * 100)}%`,
                    opacity: 1 - i * 0.14,
                  }}
                >
                  {s.value.toLocaleString()}
                </span>
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
