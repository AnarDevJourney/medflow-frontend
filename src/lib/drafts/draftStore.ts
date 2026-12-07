import dayjs from "@lib/dayjs";

// Unfinished form input kept in localStorage, so a closed tab, a reload or
// a closed modal does not throw away what was typed. One entry per signed-in
// user and form: "medflow-draft:<userId>:<form key>".
//
// Patient data lives here only briefly: entries expire after DRAFT_TTL, a
// successful save removes its entry, and signing out removes them all.

const PREFIX = "medflow-draft:";
export const DRAFT_TTL = 12 * 60 * 60 * 1000; // 12 h

interface StoredDraft {
  savedAt: number;
  // The record the draft was started from (e.g. its updatedAt): a draft
  // written against an older version is dropped instead of restored
  version: string | null;
  data: unknown;
}

export interface Draft<T> {
  data: T;
  savedAt: number;
}

// ─── Values JSON cannot hold ────────────────────────────────
// dayjs and Date come back as the same type; files are left out.

function encode(value: unknown): unknown {
  if (dayjs.isDayjs(value)) return { $dayjs: value.toISOString() };
  if (value instanceof Date) return { $date: value.toISOString() };
  if (typeof Blob !== "undefined" && value instanceof Blob) return undefined;
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = encode(v);
    return out;
  }
  return value;
}

function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.$dayjs === "string") return dayjs(record.$dayjs);
    if (typeof record.$date === "string") return new Date(record.$date);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) out[k] = decode(v);
    return out;
  }
  return value;
}

// Same content? (dayjs / Date compared by their time)
export const sameDraftValue = (a: unknown, b: unknown) =>
  JSON.stringify(encode(a)) === JSON.stringify(encode(b));

// ─── Storage ────────────────────────────────────────────────

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null; // storage disabled (private mode, policy)
  }
};

export function readDraft<T>(key: string, version: string | null): Draft<T> | null {
  const store = storage();
  const raw = store?.getItem(PREFIX + key);
  if (!store || !raw) return null;
  try {
    const stored = JSON.parse(raw) as StoredDraft;
    const expired = Date.now() - stored.savedAt > DRAFT_TTL;
    if (expired || (stored.version ?? null) !== version) {
      store.removeItem(PREFIX + key);
      return null;
    }
    return { data: decode(stored.data) as T, savedAt: stored.savedAt };
  } catch {
    store.removeItem(PREFIX + key);
    return null;
  }
}

export function writeDraft(key: string, data: unknown, version: string | null) {
  const stored: StoredDraft = { savedAt: Date.now(), version, data: encode(data) };
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(stored));
  } catch {
    // quota full: the form still works, only without a draft
  }
}

export function removeDraft(key: string) {
  storage()?.removeItem(PREFIX + key);
}

const draftKeys = (store: Storage) =>
  Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string =>
    Boolean(k?.startsWith(PREFIX)),
  );

// Signing out: no unfinished input stays behind on a shared computer
export function clearAllDrafts() {
  const store = storage();
  if (store) draftKeys(store).forEach((k) => store.removeItem(k));
}

// Expired entries go when the app starts
export function pruneDrafts() {
  const store = storage();
  if (!store) return;
  for (const k of draftKeys(store)) {
    try {
      const { savedAt } = JSON.parse(store.getItem(k) ?? "") as StoredDraft;
      if (Date.now() - savedAt > DRAFT_TTL) store.removeItem(k);
    } catch {
      store.removeItem(k);
    }
  }
}
