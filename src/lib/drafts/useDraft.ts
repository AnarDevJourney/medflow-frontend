import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { readDraft, removeDraft, sameDraftValue, writeDraft } from "./draftStore";

const SAVE_DELAY = 400; // ms after the last change

// What a form (and AppModal) can do with its draft
export interface FormDraft {
  // When the restored draft was written; null = the form opened clean
  restoredAt: number | null;
  // Write it now (closing the modal "as a draft")
  keep: () => void;
  // Remove it: after a successful save, or when the user throws it away
  clear: () => void;
  // Remove it and put the form back as it was opened
  discard: () => void;
}

interface DraftOptions<T> {
  // Which form, plus the record it edits: "patient:new", "patient:<id>".
  // null = no draft for this form
  key: string | null;
  // The form is open and its starting values are in place
  enabled: boolean;
  // The record's version (updatedAt): a draft of an older one is dropped
  version?: string | number | null;
  // Nothing worth keeping (still the starting values)
  isEmpty: (value: T) => boolean;
  onRestore: (data: T) => void;
  onDiscard: () => void;
}

// The shared part: restore when the form opens, write a few hundred ms
// after the last change, and again right away when the tab is hidden or
// closed and when the form closes.
function useDraftCore<T>(options: DraftOptions<T>) {
  const owner = useCurrentUser().data?.id;
  const storeKey =
    options.enabled && options.key && owner ? `${owner}:${options.key}` : null;
  const version = options.version == null ? null : String(options.version);

  const opts = useRef(options);
  useLayoutEffect(() => {
    opts.current = options;
  });
  const keyRef = useRef<{ key: string; version: string | null } | null>(null);
  // The last value seen while the form was open; null = nothing new to write
  const latest = useRef<{ value: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [restoredAt, setRestoredAt] = useState<number | null>(null);

  const write = useCallback(() => {
    clearTimeout(timer.current);
    const target = keyRef.current;
    const last = latest.current;
    if (!target || !last) return;
    if (opts.current.isEmpty(last.value)) removeDraft(target.key);
    else writeDraft(target.key, last.value, target.version);
  }, []);

  useEffect(() => {
    if (!storeKey) return;
    keyRef.current = { key: storeKey, version };
    latest.current = null;
    const found = readDraft<T>(storeKey, version);
    // syncing with localStorage, read once per opening
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRestoredAt(found?.savedAt ?? null);
    if (found) opts.current.onRestore(found.data);

    const onHidden = () => {
      if (document.visibilityState === "hidden") write();
    };
    window.addEventListener("pagehide", write);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", write);
      document.removeEventListener("visibilitychange", onHidden);
      write(); // the form closed: keep its last state
      keyRef.current = null;
      latest.current = null;
    };
  }, [storeKey, version, write]);

  const track = useCallback(
    (value: T) => {
      if (!keyRef.current) return;
      latest.current = { value };
      clearTimeout(timer.current);
      timer.current = setTimeout(write, SAVE_DELAY);
    },
    [write],
  );

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    latest.current = null;
    if (keyRef.current) removeDraft(keyRef.current.key);
    setRestoredAt(null);
  }, []);

  const draft = useMemo<FormDraft>(
    () => ({
      restoredAt,
      keep: write,
      clear,
      discard: () => {
        clear();
        opts.current.onDiscard();
      },
    }),
    [restoredAt, write, clear],
  );

  return { draft, track, active: storeKey !== null };
}

// A form kept in React state: pass its values as one object.
export function useDraft<T>(
  options: DraftOptions<T> & {
    value: T;
  },
): FormDraft {
  const { draft, track } = useDraftCore(options);
  const { value } = options;
  const snapshot = JSON.stringify(value ?? null);
  const latestValue = useRef(value);
  useLayoutEffect(() => {
    latestValue.current = value;
  });
  useEffect(() => {
    track(latestValue.current);
  }, [snapshot, track]);
  return draft;
}

// A React Hook Form form: watched as a whole. Empty = the form's default
// values; discard = reset() back to them.
export function useFormDraft<V extends FieldValues>(
  form: UseFormReturn<V>,
  options: {
    key: string | null;
    enabled: boolean;
    version?: string | number | null;
    // Fields never written to storage (passwords, files …)
    exclude?: (keyof V)[];
  },
): FormDraft {
  // Joined so an inline array does not change on every render
  const excluded = options.exclude?.join("|") ?? "";
  const strip = useCallback(
    (values: Partial<V>) => {
      if (!excluded) return values;
      const copy = { ...values };
      for (const field of excluded.split("|")) delete copy[field as keyof V];
      return copy;
    },
    [excluded],
  );

  const { draft, track, active } = useDraftCore<Partial<V>>({
    key: options.key,
    enabled: options.enabled,
    version: options.version,
    isEmpty: (values) =>
      sameDraftValue(values, strip((form.formState.defaultValues ?? {}) as Partial<V>)),
    onRestore: (data) =>
      form.reset(
        { ...form.getValues(), ...data },
        { keepDefaultValues: true, keepErrors: false },
      ),
    onDiscard: () => form.reset(),
  });

  useEffect(() => {
    if (!active) return;
    const subscription = form.watch((values) => track(strip(values as Partial<V>)));
    return () => subscription.unsubscribe();
  }, [active, form, track, strip]);

  return draft;
}
