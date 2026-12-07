import { CloseOutlined, CompassOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { isOverlayOpen } from "@features/shortcuts/utils/keys";
import { isTipSeen } from "@features/shortcuts/utils/tip";
import { useHelp } from "../HelpContext";
import { hasTour, type HelpTourId } from "../topics";
import { availableSteps, isTourSeen, markTourSeen } from "../utils/tours";
import styles from "./TourOffer.module.css";

const DELAY = 1500;

// First visit of a page that has a tour: a small corner card offers it,
// once per user. Waits for the keyboard tip to be gone (one card at a time)
// and never shows behind a dialog or during a tour.
export function TourOffer() {
  const { t } = useTranslation();
  const { pageTopic, tour, startTour } = useHelp();
  const userId = useCurrentUser().data?.id;
  const [offer, setOffer] = useState<{ id: HelpTourId; steps: number } | null>(null);

  useEffect(() => {
    if (!userId || !pageTopic || !hasTour(pageTopic) || isTourSeen(userId, pageTopic)) {
      return;
    }
    const id = pageTopic;
    const timer = setTimeout(() => {
      if (!isTipSeen() || isOverlayOpen()) return;
      const steps = availableSteps(id).length;
      if (steps >= 2) setOffer({ id, steps });
    }, DELAY);
    return () => clearTimeout(timer);
  }, [pageTopic, userId]);

  // An offer belongs to the page it was made on
  if (!offer || offer.id !== pageTopic || tour || !userId) return null;

  const dismiss = () => {
    markTourSeen(userId, offer.id);
    setOffer(null);
  };

  return (
    <aside className={styles.card} role="status" aria-label={t("help.tour.offerTitle")}>
      <span className={styles.iconTile}>
        <CompassOutlined />
      </span>
      <div className={styles.body}>
        <strong className={styles.title}>{t("help.tour.offerTitle")}</strong>
        <p className={styles.text}>
          {t("help.tour.offerText", {
            topic: t(`help.topics.${offer.id}`),
            count: offer.steps,
          })}
        </p>
        <div className={styles.actions}>
          <Button
            size="small"
            type="primary"
            onClick={() => {
              dismiss();
              startTour(offer.id);
            }}
          >
            {t("help.tour.start")}
          </Button>
          <Button size="small" type="text" onClick={dismiss}>
            {t("help.tour.notNow")}
          </Button>
        </div>
      </div>
      <Button
        type="text"
        size="small"
        className={styles.close}
        icon={<CloseOutlined />}
        aria-label={t("help.tour.notNow")}
        onClick={dismiss}
      />
    </aside>
  );
}
