import { BgColorsOutlined } from "@ant-design/icons";
import { Button, Divider, Layout, Tooltip } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router-dom";
import { MedflowTableSync } from "@components/data-table";
import { LanguageSwitcher } from "@components/ui/LanguageSwitcher";
import { AppearanceDrawer } from "@features/appearance/components/AppearanceDrawer";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { HelpButton, HelpPanel, HelpProvider, HelpTour, TourOffer } from "@features/help";
import {
  HeaderSearch,
  ShortcutsButton,
  ShortcutsProvider,
  ShortcutsTip,
} from "@features/shortcuts";
import { ProfileTransferModal, useProfileImportEpoch } from "@features/profile-transfer";
import { NotificationBell } from "@features/notifications/components/NotificationBell";
import { useNotificationSocket } from "@features/notifications/hooks/useNotificationSocket";
import { Sidebar } from "@features/sidebar/components/Sidebar";
import { ServiceBanner } from "./ServiceBanner";
import { UserMenu } from "./UserMenu";
import styles from "./AppLayout.module.css";

// Shell of every signed-in page (inside RequireAuth): sidebar, top bar
// (search / command palette, shortcuts, appearance, language, notifications,
// account), the page and the help panel docked on the right (F1).
// ShortcutsProvider owns the keyboard shortcuts, HelpProvider the panel.
export function AppLayout() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  // an imported profile brings new table settings: the provider starts over
  const importEpoch = useProfileImportEpoch();
  useNotificationSocket();

  return (
    <HelpProvider>
      <ShortcutsProvider onAppearance={() => setAppearanceOpen(true)}>
        <Layout className={styles.layout}>
          <Sidebar />
          <Layout className={styles.main}>
            <Layout.Header className={styles.header}>
              <HeaderSearch />
              <div className={styles.headerRight}>
                <HelpButton />
                <ShortcutsButton />
                <Tooltip title={t("appearance.title")}>
                  <Button
                    type="text"
                    icon={<BgColorsOutlined />}
                    aria-label={t("appearance.title")}
                    onClick={() => setAppearanceOpen(true)}
                  />
                </Tooltip>
                <LanguageSwitcher />
                <span className={styles.tourSlot} data-tour="notifications">
                  <NotificationBell />
                </span>
                <Divider orientation="vertical" className={styles.divider} />
                {user && (
                  <span className={styles.tourSlot} data-tour="account">
                    <UserMenu user={user} onAppearance={() => setAppearanceOpen(true)} />
                  </span>
                )}
              </div>
            </Layout.Header>
            <Layout.Content className={styles.content}>
              <ServiceBanner />
              <MedflowTableSync key={importEpoch}>
                <Outlet />
              </MedflowTableSync>
            </Layout.Content>
          </Layout>
          <HelpPanel />
          <AppearanceDrawer
            open={appearanceOpen}
            onClose={() => setAppearanceOpen(false)}
          />
          <ProfileTransferModal />
          <ShortcutsTip />
          <TourOffer />
          <HelpTour />
        </Layout>
      </ShortcutsProvider>
    </HelpProvider>
  );
}
