import { CloudUploadOutlined } from "@ant-design/icons";
import { Button, Segmented } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchInput } from "@components/ui/SearchInput";
import { useCan } from "@features/permissions/hooks/usePermissions";
import type { FileCategory } from "../services/filesService";
import { FileList } from "./FileList";
import { UploadFilesModal } from "./UploadFilesModal";
import styles from "./Files.module.css";

type Filter = "all" | Extract<FileCategory, "PATIENT_DOCUMENT" | "LAB_RESULT">;

// Patient page "Documents" tab: referral letters, outside reports, scans
// (PATIENT_DOCUMENT) and — for clinical roles — the analyser reports of the
// patient's lab orders (LAB_RESULT). Upload only for an active patient.
export function PatientDocumentsTab({
  patientId,
  patientActive,
}: {
  patientId: string;
  patientActive: boolean;
}) {
  const { t } = useTranslation();
  const can = useCan();
  const docs = can("files.patient_documents");
  const labs = can("files.lab_results");
  const [filter, setFilter] = useState<Filter>(docs ? "all" : "LAB_RESULT");
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const canUpload = docs && can("files.upload") && patientActive;
  const category = filter === "all" ? undefined : filter;

  const uploadButton = canUpload && (
    <Button
      type="primary"
      icon={<CloudUploadOutlined />}
      onClick={() => setUploading(true)}
    >
      {t("files.patientTab.upload")}
    </Button>
  );

  return (
    <section className={styles.tab}>
      <div className={styles.toolbar}>
        {docs && labs && (
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("files.patientTab.all") },
              { value: "PATIENT_DOCUMENT", label: t("files.patientTab.documents") },
              { value: "LAB_RESULT", label: t("files.patientTab.labResults") },
            ]}
          />
        )}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("files.patientTab.search")}
          className={styles.search}
        />
        <span className={styles.toolbarEnd}>{uploadButton}</span>
      </div>
      <FileList
        key={`${filter}|${search}`}
        query={{ patientId, category, search: search || undefined }}
        showCategory={filter === "all"}
        emptyTitle={
          search ? t("files.patientTab.noMatch") : t(`files.patientTab.empty.${filter}`)
        }
        emptyDescription={
          search
            ? undefined
            : filter === "LAB_RESULT"
              ? t("files.patientTab.emptyLabText")
              : canUpload
                ? t("files.patientTab.emptyText")
                : undefined
        }
        emptyAction={!search && filter !== "LAB_RESULT" ? uploadButton : undefined}
      />
      {canUpload && (
        <UploadFilesModal
          open={uploading}
          onClose={() => setUploading(false)}
          category="PATIENT_DOCUMENT"
          ownerId={patientId}
          title={t("files.patientTab.uploadTitle")}
          description={t("files.patientTab.uploadText")}
        />
      )}
    </section>
  );
}
