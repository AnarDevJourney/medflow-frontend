import { Tour, type TourProps } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useHelp } from "../HelpContext";
import { useHelpTours } from "../hooks/useHelpTours";
import { HELP_TOURS, type HelpTourId, type TourStepMeta } from "../topics";
import { availableSteps, markTourSeen, resolveTarget } from "../utils/tours";
import styles from "./HelpTour.module.css";

// The guided tour of the current page (AntD Tour). Steps whose element is
// not on the screen (another role, another view) are left out.
export function HelpTour() {
  const { tour, endTour } = useHelp();
  const texts = useHelpTours(tour !== null);
  if (!tour || !texts.data) return null;
  return <TourRun key={tour} id={tour} texts={texts.data[tour]} onEnd={endTour} />;
}

function TourRun({
  id,
  texts,
  onEnd,
}: {
  id: HelpTourId;
  texts: Record<string, { title: string; text: string }>;
  onEnd: () => void;
}) {
  const { t } = useTranslation();
  const userId = useCurrentUser().data?.id;
  const [current, setCurrent] = useState(0);
  // Resolved once, when the tour starts
  const [stepIds] = useState(() => availableSteps(id).map(([stepId]) => stepId));

  useEffect(() => {
    if (stepIds.length === 0) onEnd();
  }, [stepIds, onEnd]);

  const steps = useMemo<TourProps["steps"]>(
    () =>
      stepIds.map((stepId, index) => {
        const meta = (HELP_TOURS[id] as Record<string, TourStepMeta>)[stepId];
        const last = index === stepIds.length - 1;
        return {
          title: texts[stepId].title,
          description: texts[stepId].text,
          target: () => resolveTarget(meta) ?? document.body,
          placement: meta.placement,
          nextButtonProps: { children: t(last ? "help.tour.finish" : "help.tour.next") },
          prevButtonProps: { children: t("help.tour.back") },
        };
      }),
    [stepIds, id, texts, t],
  );

  const finish = () => {
    if (userId) markTourSeen(userId, id);
    onEnd();
  };

  if (stepIds.length === 0) return null;
  return (
    <Tour
      open
      current={current}
      onChange={setCurrent}
      onClose={finish}
      onFinish={finish}
      steps={steps}
      zIndex={1100}
      gap={{ offset: 6, radius: 10 }}
      scrollIntoViewOptions={{ block: "center", behavior: "smooth" }}
      rootClassName={styles.tour}
      indicatorsRender={(index, total) => (
        <span className={styles.counter}>
          {t("help.tour.counter", { current: index + 1, total })}
        </span>
      )}
    />
  );
}
