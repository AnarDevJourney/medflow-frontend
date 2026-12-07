import { ArrowRightOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import { Popover } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useHelp } from "../HelpContext";
import { HELP_HINTS, HELP_TOPIC_BY_ID, type HelpHintId } from "../topics";
import { useCan } from "@features/permissions/hooks/usePermissions";
import styles from "./HelpHint.module.css";

// A small "?" next to a complex spot. Hover / focus shows two sentences;
// "Read more" opens the help panel at the matching section.
// <HelpHint id="splitPayment" />
export function HelpHint({ id, className }: { id: HelpHintId; className?: string }) {
  const { t } = useTranslation();
  const { openHelp } = useHelp();
  const can = useCan();
  const [open, setOpen] = useState(false);
  const target = HELP_HINTS[id];
  const title = t(`help.hints.${id}.title`);
  // The topic itself is hidden from this user: still show the short text
  const canRead = can(HELP_TOPIC_BY_ID.get(target.topic)?.permission);

  const content = (
    <div className={styles.content}>
      <strong className={styles.title}>{title}</strong>
      <p className={styles.text}>{t(`help.hints.${id}.text`)}</p>
      {canRead && (
        <button
          type="button"
          className={styles.more}
          onClick={() => {
            setOpen(false);
            openHelp(target);
          }}
        >
          {t("help.readMore")}
          <ArrowRightOutlined />
        </button>
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      open={open}
      onOpenChange={setOpen}
      trigger={["hover", "focus"]}
      placement="top"
      mouseEnterDelay={0.15}
      mouseLeaveDelay={0.2}
    >
      <button
        type="button"
        className={`${styles.hint} ${className ?? ""}`}
        aria-label={t("help.hintLabel", { title })}
        onClick={(event) => {
          // inside clickable headers / labels: do not toggle them
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        <QuestionCircleOutlined />
      </button>
    </Popover>
  );
}
