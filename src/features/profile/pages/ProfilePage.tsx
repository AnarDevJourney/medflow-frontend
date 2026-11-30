import { useTranslation } from "react-i18next";
import { PageHeader } from "@components/ui/PageHeader";
import { RoleTag } from "@components/ui/RoleTag";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { ChangePasswordCard } from "../components/ChangePasswordCard";
import { MyScheduleCard } from "../components/MyScheduleCard";
import { PersonalInfoCard } from "../components/PersonalInfoCard";
import { PreferencesCard } from "../components/PreferencesCard";
import { ProfilePhoto } from "../components/ProfilePhoto";
import { WorkProfileCard } from "../components/WorkProfileCard";
import styles from "./ProfilePage.module.css";

// Own account: photo, name, work profile, weekly schedule (doctors), password,
// language and appearance
export function ProfilePage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  if (!user) return null;

  return (
    <div className={styles.page}>
      <PageHeader title={t("profile.title")} subtitle={t("profile.subtitle")} />
      <div className={styles.layout}>
        <aside className={styles.identity}>
          <ProfilePhoto user={user} />
          <div className={styles.name}>
            {user.firstName} {user.lastName}
          </div>
          <div className={styles.email}>{user.email}</div>
          <RoleTag role={user.role} />
        </aside>
        <div className={styles.cards}>
          <PersonalInfoCard user={user} />
          <WorkProfileCard />
          <MyScheduleCard />
          <ChangePasswordCard />
          <PreferencesCard />
        </div>
      </div>
    </div>
  );
}
