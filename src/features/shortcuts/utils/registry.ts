import { isEditable, isOverlayOpen, matches, parseCombo, type ParsedCombo } from "./keys";

// One window listener for the whole app. Bindings registered later win
// (a page's "n" beats a global one), and two-key sequences ("g p") are
// handled here: after the first key we wait a moment for the second.

export interface BindingOptions {
  // Also while typing in a field (e.g. mod+k)
  allowInInputs?: boolean;
  // Also while a modal / drawer is open
  allowWithOverlay?: boolean;
}

interface Binding extends BindingOptions {
  steps: ParsedCombo[]; // 1 = a single combo, 2 = a sequence
  run: (event: KeyboardEvent) => void;
}

const SEQUENCE_TIMEOUT = 1200;
const bindings: Binding[] = [];
let pending: { first: ParsedCombo; at: number } | null = null;
let listening = false;

const allowed = (binding: Binding, event: KeyboardEvent) =>
  (binding.allowInInputs || !isEditable(event.target)) &&
  (binding.allowWithOverlay || !isOverlayOpen());

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.repeat) return;
  const newestFirst = [...bindings].reverse();

  if (pending && Date.now() - pending.at < SEQUENCE_TIMEOUT) {
    const first = pending.first;
    pending = null;
    const hit = newestFirst.find(
      (b) =>
        b.steps.length === 2 &&
        b.steps[0].key === first.key &&
        matches(b.steps[1], event) &&
        allowed(b, event),
    );
    if (hit) {
      event.preventDefault();
      hit.run(event);
      return;
    }
  }
  pending = null;

  const single = newestFirst.find(
    (b) => b.steps.length === 1 && matches(b.steps[0], event) && allowed(b, event),
  );
  if (single) {
    event.preventDefault();
    single.run(event);
    return;
  }

  const starts = newestFirst.find(
    (b) => b.steps.length === 2 && matches(b.steps[0], event) && allowed(b, event),
  );
  if (starts) pending = { first: starts.steps[0], at: Date.now() };
}

// "g p" = press G, then P
export function registerHotkey(
  combo: string,
  run: (event: KeyboardEvent) => void,
  options: BindingOptions = {},
): () => void {
  const binding: Binding = { ...options, steps: combo.split(" ").map(parseCombo), run };
  bindings.push(binding);
  if (!listening) {
    window.addEventListener("keydown", onKeyDown);
    listening = true;
  }
  return () => {
    const index = bindings.indexOf(binding);
    if (index >= 0) bindings.splice(index, 1);
  };
}
