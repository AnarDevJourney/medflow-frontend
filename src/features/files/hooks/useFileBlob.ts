import { useEffect, useState } from "react";
import { getDownloadUrl } from "../services/filesService";

export type BlobState =
  | { status: "idle" }
  | { status: "loading"; progress: number | null }
  | { status: "ready"; url: string }
  | { status: "error"; error: unknown };

// The file's bytes for the preview: a presigned "inline" URL (valid a
// minute) is fetched once into a blob, so the viewer never depends on the
// URL staying valid (PDF viewers read lazily, zoom re-renders images).
// The object URL is revoked when the file changes or the viewer closes.
// mode "url": no download — the presigned URL itself (PDFs: the browser's
// viewer then shows the real file name and streams the file at once).
export function useFileBlob(
  fileId: string | null,
  attempt = 0,
  mode: "blob" | "url" = "blob",
): BlobState {
  // the state of one load, tagged with what it belongs to: a stale result
  // (another file, an older attempt) is never shown
  const key = fileId ? `${fileId}#${attempt}#${mode}` : null;
  const [loaded, setLoaded] = useState<{ key: string; state: BlobState } | null>(null);

  useEffect(() => {
    if (!fileId || !key) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    const setState = (state: BlobState) => setLoaded({ key, state });

    void (async () => {
      try {
        const { url } = await getDownloadUrl(fileId, "inline");
        if (mode === "url") {
          if (!controller.signal.aborted) setState({ status: "ready", url });
          return;
        }
        const res = await fetch(url, { signal: controller.signal, credentials: "omit" });
        if (!res.ok || !res.body) throw new Error(`Storage answered ${res.status}`);
        const total = Number(res.headers.get("content-length")) || 0;
        const reader = res.body.getReader();
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let loaded = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          loaded += value.length;
          if (total) {
            setState({ status: "loading", progress: Math.round((loaded / total) * 100) });
          }
        }
        const type = res.headers.get("content-type") ?? undefined;
        objectUrl = URL.createObjectURL(new Blob(chunks, { type }));
        if (!controller.signal.aborted) setState({ status: "ready", url: objectUrl });
      } catch (error) {
        if (!controller.signal.aborted) setState({ status: "error", error });
      }
    })();

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId, key, mode]);

  if (!key) return { status: "idle" };
  return loaded?.key === key ? loaded.state : { status: "loading", progress: null };
}
