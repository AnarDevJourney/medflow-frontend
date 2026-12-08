import {
  AppstoreOutlined,
  BgColorsOutlined,
  DownloadOutlined,
  GlobalOutlined,
  InboxOutlined,
  MenuOutlined,
  TableOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Checkbox, Modal, Skeleton, Tabs, Upload } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import dayjs from "@lib/dayjs";
import { toApiError } from "@lib/api/errors";
import {
  closeProfileTransfer,
  markProfileImported,
  useProfileTransferOpen,
} from "../profileTransferStore";
import {
  exportProfile,
  exportToFile,
  importProfile,
  parseProfileFile,
  PROFILE_SECTIONS,
  type ParseError,
  type ProfileFile,
  type ProfileSection,
} from "../services/profileTransferService";
import styles from "./ProfileTransferModal.module.css";

const ICONS: Record<ProfileSection, ReactNode> = {
  theme: <BgColorsOutlined />,
  sidebar: <MenuOutlined />,
  dashboard: <AppstoreOutlined />,
  tables: <TableOutlined />,
  client: <GlobalOutlined />,
};

// "Move my settings": download this account's UI settings as a file, or
// apply such a file here. Lives in AppLayout (outside the table settings
// provider, which starts over after an import).
export function ProfileTransferModal() {
  const { t } = useTranslation();
  const open = useProfileTransferOpen();
  const [tab, setTab] = useState<"export" | "import">("export");

  return (
    <Modal
      open={open}
      onCancel={closeProfileTransfer}
      title={t("profileTransfer.title")}
      footer={null}
      width={560}
      destroyOnHidden
      afterOpenChange={(visible) => !visible && setTab("export")}
    >
      <p className={styles.intro}>{t("profileTransfer.intro")}</p>
      <Tabs
        activeKey={tab}
        onChange={(key) => setTab(key as typeof tab)}
        items={[
          {
            key: "export",
            label: t("profileTransfer.exportTab"),
            icon: <DownloadOutlined />,
            children: <ExportPane />,
          },
          {
            key: "import",
            label: t("profileTransfer.importTab"),
            icon: <UploadOutlined />,
            children: <ImportPane />,
          },
        ]}
      />
    </Modal>
  );
}

// One line per section: what it is and how much of it there is
function useSectionSummary() {
  const { t } = useTranslation();
  return (section: ProfileSection, profile: ProfileFile): string => {
    const s = profile.sections;
    switch (section) {
      case "sidebar":
        return t("profileTransfer.sidebarSummary", {
          groups: s.sidebar?.groups
            ? t("profileTransfer.groups", { count: s.sidebar.groups.length })
            : t("profileTransfer.defaultGroups"),
          favorites: s.sidebar?.favorites?.length ?? 0,
        });
      case "dashboard":
        return s.dashboard?.widgets
          ? t("profileTransfer.dashboardSummary", { count: s.dashboard.widgets.length })
          : t("profileTransfer.defaultLayout");
      case "tables":
        return t("profileTransfer.tablesSummary", { count: s.tables?.length ?? 0 });
      default:
        return t(`profileTransfer.hints.${section}`);
    }
  };
}

function SectionList({
  profile,
  sections,
  chosen,
  onChange,
}: {
  profile: ProfileFile;
  sections: ProfileSection[];
  chosen: ProfileSection[];
  onChange: (chosen: ProfileSection[]) => void;
}) {
  const { t } = useTranslation();
  const summary = useSectionSummary();
  return (
    <Checkbox.Group
      className={styles.sections}
      value={chosen}
      onChange={(value) => onChange(value)}
    >
      {sections.map((section) => (
        <Checkbox key={section} value={section} className={styles.section}>
          <span className={styles.sectionIcon} aria-hidden>
            {ICONS[section]}
          </span>
          <span className={styles.sectionText}>
            <span className={styles.sectionTitle}>
              {t(`profileTransfer.sections.${section}`)}
            </span>
            <span className={styles.sectionHint}>{summary(section, profile)}</span>
          </span>
        </Checkbox>
      ))}
    </Checkbox.Group>
  );
}

function ExportPane() {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<ProfileSection[]>(PROFILE_SECTIONS);
  const profile = useQuery({
    queryKey: ["configurations", "profile-export"],
    queryFn: exportProfile,
    staleTime: 0,
    gcTime: 0,
  });

  if (profile.isPending) return <Skeleton active paragraph={{ rows: 5 }} />;
  if (profile.isError) {
    return (
      <Alert
        type="error"
        showIcon
        title={t("profileTransfer.loadError")}
        action={
          <Button onClick={() => void profile.refetch()}>{t("common.retry")}</Button>
        }
      />
    );
  }

  return (
    <div className={styles.pane}>
      <SectionList
        profile={profile.data}
        sections={PROFILE_SECTIONS}
        chosen={chosen}
        onChange={setChosen}
      />
      <p className={styles.note}>{t("profileTransfer.exportNote")}</p>
      <div className={styles.actions}>
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          disabled={chosen.length === 0}
          onClick={() => void exportToFile(profile.data, chosen)}
        >
          {t("profileTransfer.download")}
        </Button>
      </div>
    </div>
  );
}

function ImportPane() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<ProfileFile | null>(null);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState<ParseError | null>(null);
  const [chosen, setChosen] = useState<ProfileSection[]>([]);
  const [applying, setApplying] = useState(false);

  const present = profile ? PROFILE_SECTIONS.filter((s) => profile.sections[s]) : [];

  const pick = async (file: File) => {
    const result = await parseProfileFile(file);
    setFileName(file.name);
    if ("error" in result) {
      setProfile(null);
      setParseError(result.error);
      return;
    }
    setParseError(null);
    setProfile(result.profile);
    setChosen(PROFILE_SECTIONS.filter((s) => result.profile.sections[s]));
  };

  const apply = async () => {
    if (!profile) return;
    setApplying(true);
    try {
      await importProfile(profile, chosen);
      // fresh settings everywhere: queries refetch (and rewrite their
      // pre-paint snapshots), the table settings cache starts over
      await queryClient.invalidateQueries({ queryKey: ["configurations"] });
      markProfileImported();
      void message.success(t("profileTransfer.imported"));
      closeProfileTransfer();
    } catch (error) {
      const apiError = toApiError(error);
      void message.error(
        apiError.code === "VALIDATION_ERROR"
          ? t("profileTransfer.invalidFile")
          : t("profileTransfer.importError"),
      );
    } finally {
      setApplying(false);
    }
  };

  if (!profile) {
    return (
      <div className={styles.pane}>
        <Upload.Dragger
          accept=".json,application/json"
          showUploadList={false}
          beforeUpload={(file) => {
            void pick(file);
            return false; // read here, never uploaded as is
          }}
        >
          <p className={styles.dropIcon}>
            <InboxOutlined />
          </p>
          <p className={styles.dropTitle}>{t("profileTransfer.dropTitle")}</p>
          <p className={styles.dropHint}>{t("profileTransfer.dropHint")}</p>
        </Upload.Dragger>
        {parseError && (
          <Alert
            type="error"
            showIcon
            title={t(`profileTransfer.parseErrors.${parseError}`, { name: fileName })}
          />
        )}
      </div>
    );
  }

  return (
    <div className={styles.pane}>
      <div className={styles.fileRow}>
        <span className={styles.fileName}>{fileName}</span>
        {profile.exportedAt && (
          <span className={styles.fileDate}>
            {t("profileTransfer.exportedAt", {
              date: dayjs(profile.exportedAt).format("DD.MM.YYYY HH:mm"),
            })}
          </span>
        )}
        <Button type="link" size="small" onClick={() => setProfile(null)}>
          {t("profileTransfer.otherFile")}
        </Button>
      </div>
      <SectionList
        profile={profile}
        sections={present}
        chosen={chosen}
        onChange={setChosen}
      />
      <Alert type="warning" showIcon title={t("profileTransfer.replaceWarning")} />
      <p className={styles.note}>{t("profileTransfer.roleNote")}</p>
      <div className={styles.actions}>
        <Button onClick={closeProfileTransfer}>{t("common.cancel")}</Button>
        <Button
          type="primary"
          loading={applying}
          disabled={chosen.length === 0}
          onClick={() => void apply()}
        >
          {t("profileTransfer.apply")}
        </Button>
      </div>
    </div>
  );
}
