import { useCallback, useEffect, useRef, useState } from "react";
import type { Encounter, EncounterNotes } from "../services/encountersService";
import { useEncounterActions } from "./useEncounters";

const SAVE_DELAY_MS = 800;

export interface NotesDraft {
  chiefComplaint: string;
  examinationNotes: string;
  treatmentPlan: string;
  followUpInDays: number | null;
}

type Saved = Required<EncounterNotes>;
const TEXT_FIELDS = ["chiefComplaint", "examinationNotes", "treatmentPlan"] as const;

const draftOf = (e: Encounter): NotesDraft => ({
  chiefComplaint: e.chiefComplaint ?? "",
  examinationNotes: e.examinationNotes ?? "",
  treatmentPlan: e.treatmentPlan ?? "",
  followUpInDays: e.followUpInDays,
});

// What the server stores for a draft (it trims, blank = null)
const normalize = (d: NotesDraft): Saved => ({
  chiefComplaint: d.chiefComplaint.trim() || null,
  examinationNotes: d.examinationNotes.trim() || null,
  treatmentPlan: d.treatmentPlan.trim() || null,
  followUpInDays: d.followUpInDays,
});

const changesOf = (current: Saved, saved: Saved): EncounterNotes => {
  const changes: EncounterNotes = {};
  for (const field of TEXT_FIELDS) {
    if (current[field] !== saved[field]) changes[field] = current[field];
  }
  if (current.followUpInDays !== saved.followUpInDays) {
    changes.followUpInDays = current.followUpInDays;
  }
  return changes;
};

export type SaveState = "idle" | "saving" | "saved" | "error";

// The doctor's notes, saved while they type: 0.8 s after the last change
// only the changed fields go to the server. flush() saves right away
// (before closing the visit); leaving the page saves what is pending.
export function useEncounterDraft(encounter: Encounter | undefined, editable: boolean) {
  const { update } = useEncounterActions();
  const [visitId, setVisitId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NotesDraft | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [state, setState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  // Start from the server's notes once per visit (later refetches must
  // not overwrite what is being typed)
  if (encounter && visitId !== encounter.id) {
    setVisitId(encounter.id);
    setDraft(draftOf(encounter));
    setSaved(normalize(draftOf(encounter)));
    setState("idle");
  }

  const changes = draft && saved ? changesOf(normalize(draft), saved) : {};
  const dirty = Object.keys(changes).length > 0;

  // One save at a time: a second one waits for the first
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const save = useCallback((): Promise<boolean> => {
    if (!encounter || !editable || !dirty) return chain.current;
    const sending = changes;
    chain.current = chain.current.then(async () => {
      setState("saving");
      try {
        await update.mutateAsync({ id: encounter.id, notes: sending });
        setSaved((prev) => (prev ? ({ ...prev, ...sending } as Saved) : prev));
        setSavedAt(new Date());
        setState("saved");
        return true;
      } catch {
        setState("error");
        return false;
      }
    });
    return chain.current;
    // `changes` is derived from draft + saved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encounter, editable, dirty, draft, saved, update]);

  useEffect(() => {
    if (!dirty || !editable) return;
    const timer = window.setTimeout(() => void save(), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [dirty, editable, save]);

  // Leaving the page (or the visit) with unsaved text still saves it
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  }, [save]);
  useEffect(() => () => void latestSave.current(), []);

  // Closing the tab while a change is unsaved: the browser asks first
  useEffect(() => {
    if (!dirty && state !== "saving") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, state]);

  const setField = useCallback(
    <K extends keyof NotesDraft>(field: K, value: NotesDraft[K]) =>
      setDraft((prev) => (prev ? { ...prev, [field]: value } : prev)),
    [],
  );

  return { draft, setField, dirty, state, savedAt, flush: save };
}
