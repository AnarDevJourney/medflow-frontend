import { Card, Input, Segmented } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@components/ui/PageHeader";
import {
  PatientPicker,
  type PatientRef,
} from "@features/appointments/components/PatientPicker";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { FileList, FileUploader, type FileCategory } from "@features/files";
import styles from "./FilesDemoPage.module.css";

type Kind = Extract<FileCategory, "PATIENT_DOCUMENT" | "AVATAR">;

// Dev-only playground of the file components (route /dev/files, not in
// production builds) against the real file-service: pick a patient, upload
// documents (or your own photo), see them listed and open the viewer.
export function FilesDemoPage() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const [kind, setKind] = useState<Kind>("PATIENT_DOCUMENT");
  const [patient, setPatient] = useState<PatientRef | null>(null);
  const [note, setNote] = useState("");

  const ownerId = kind === "AVATAR" ? (me.data?.id ?? null) : (patient?.id ?? null);
  const query =
    kind === "AVATAR"
      ? { ownerType: "USER" as const, ownerId: ownerId ?? "" }
      : { patientId: ownerId ?? "" };

  return (
    <div className={styles.page}>
      <PageHeader title={t("files.dev.title")} subtitle={t("files.dev.subtitle")} />
      <Card title={t("files.dev.uploadTitle")}>
        <div className={styles.controls}>
          <label className={styles.field}>
            <span>{t("files.dev.kind")}</span>
            <Segmented<Kind>
              value={kind}
              onChange={setKind}
              options={[
                { value: "PATIENT_DOCUMENT", label: t("files.dev.document") },
                { value: "AVATAR", label: t("files.dev.avatar") },
              ]}
            />
          </label>
          {kind === "PATIENT_DOCUMENT" && (
            <>
              <label className={styles.field}>
                <span>{t("files.dev.patient")}</span>
                <PatientPicker value={patient} onChange={setPatient} />
              </label>
              <label className={styles.field}>
                <span>{t("files.dev.note")}</span>
                <Input
                  value={note}
                  maxLength={255}
                  placeholder={t("files.dev.notePlaceholder")}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </>
          )}
        </div>
        <FileUploader
          key={`${kind}-${ownerId ?? "none"}`}
          category={kind}
          ownerId={ownerId}
          multiple={kind !== "AVATAR"}
          description={kind === "AVATAR" ? undefined : note}
          hint={!ownerId ? t("files.dev.noPatient") : undefined}
        />
      </Card>
      <Card title={t("files.dev.filesTitle")}>
        {ownerId ? (
          <FileList query={query} />
        ) : (
          <span className={styles.muted}>{t("files.dev.noPatient")}</span>
        )}
      </Card>
    </div>
  );
}
