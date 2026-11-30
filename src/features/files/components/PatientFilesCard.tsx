import { ArrowRightOutlined, PaperClipOutlined, PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { InfoCard } from "@components/detail-page";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { patientPath } from "@router/paths";
import { useFiles } from "../hooks/useFiles";
import { FileList } from "./FileList";
import { UploadFilesModal } from "./UploadFilesModal";
import styles from "./Files.module.css";

const SHOWN = 4;

// Visit page side panel: the patient's latest documents (referrals, outside
// reports the patient brought) — open, download, or add one during the visit
export function PatientFilesCard({ patientId }: { patientId: string }) {
  const { t } = useTranslation();
  const can = useCan();
  const [uploading, setUploading] = useState(false);
  const total = useFiles({ patientId, page: 1, limit: SHOWN }).data?.meta.total ?? 0;
  const canUpload = can("files.upload") && can("files.patient_documents");

  return (
    <InfoCard
      icon={<PaperClipOutlined />}
      title={t("files.card.title")}
      action={
        <span className={styles.cardHeaderActions}>
          {canUpload && (
            <Button
              type="text"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => setUploading(true)}
              aria-label={t("files.card.add")}
              title={t("files.card.add")}
            />
          )}
          {total > SHOWN && (
            <Link to={`${patientPath(patientId)}?tab=documents`} className={styles.more}>
              {t("files.card.all", { count: total })}{" "}
              <ArrowRightOutlined aria-hidden="true" />
            </Link>
          )}
        </span>
      }
    >
      <FileList
        query={{ patientId }}
        pageSize={SHOWN}
        layout="list"
        showCategory
        compactEmpty
        emptyTitle={t("files.card.empty")}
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
    </InfoCard>
  );
}
