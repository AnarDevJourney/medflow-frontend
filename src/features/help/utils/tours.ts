import { HELP_TOURS, type HelpTourId, type TourStepMeta } from "../topics";

// Which tours a user has already seen or declined, per browser and user.
// Seen = the corner offer never comes back; the tour still starts from the
// help panel ("Show me") at any time.
const keyFor = (userId: string) => `medflow-tours-seen:${userId}`;

function readSeen(userId: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(keyFor(userId)) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export const isTourSeen = (userId: string, id: HelpTourId) =>
  readSeen(userId).includes(id);

export function markTourSeen(userId: string, id: HelpTourId) {
  const seen = readSeen(userId);
  if (seen.includes(id)) return;
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify([...seen, id]));
  } catch {
    // private mode: the offer may show again next time
  }
}

// The element a step points at, if it is on the screen right now
export function resolveTarget(meta: TourStepMeta): HTMLElement | null {
  const found = document.querySelector<HTMLElement>(meta.selector);
  const element = meta.closest ? found?.closest<HTMLElement>(meta.closest) : found;
  return element && element.getClientRects().length > 0 ? element : null;
}

// Step ids of a tour whose elements are on this page now
export const availableSteps = (id: HelpTourId) =>
  (Object.entries(HELP_TOURS[id]) as [string, TourStepMeta][]).filter(
    ([, meta]) => resolveTarget(meta) !== null,
  );
