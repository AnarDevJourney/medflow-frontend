import { QuestionCircleFilled, QuestionCircleOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { WithShortcut } from "@features/shortcuts";
import { useHelp } from "../HelpContext";

// Top-bar button: opens / closes the help panel (F1)
export function HelpButton() {
  const { t } = useTranslation();
  const { open, toggleHelp } = useHelp();
  return (
    <Tooltip title={<WithShortcut label={t("help.title")} combo="f1" />}>
      <Button
        type="text"
        icon={open ? <QuestionCircleFilled /> : <QuestionCircleOutlined />}
        aria-label={t("help.title")}
        aria-pressed={open}
        data-tour="help-button"
        onClick={toggleHelp}
        style={open ? { color: "var(--color-primary)" } : undefined}
      />
    </Tooltip>
  );
}
