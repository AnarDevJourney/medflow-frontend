// Files: one upload control, a list with previews, the viewer. Other
// features import from here.
export { FileUploader, type FileUploaderProps } from "./components/FileUploader";
export { FileList, type FileListProps } from "./components/FileList";
export { FilePreviewModal } from "./components/FilePreviewModal";
export { FileThumb } from "./components/FileThumb";
export { FileTypeIcon } from "./components/FileTypeIcon";
export { AttachedFile } from "./components/AttachedFile";
export { UploadFilesModal } from "./components/UploadFilesModal";
export { PatientDocumentsTab } from "./components/PatientDocumentsTab";
export { PatientFilesCard } from "./components/PatientFilesCard";
export {
  useFile,
  useFiles,
  useDeleteFile,
  useDownloadFile,
  filesKey,
} from "./hooks/useFiles";
export { useFileUpload } from "./hooks/useFileUpload";
export * from "./services/filesService";
export { formatBytes, CATEGORY_RULES as FILE_RULES } from "./utils/fileRules";
