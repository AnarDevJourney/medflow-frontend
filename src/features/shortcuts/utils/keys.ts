// Keyboard helpers shared by the shortcut dispatcher and the <Kbd> hints.

export const IS_MAC =
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad/i.test(
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ?? navigator.platform,
  );

// What a key token looks like on a keycap
export function keyLabel(token: string): string {
  switch (token) {
    case "mod":
      return IS_MAC ? "⌘" : "Ctrl";
    case "shift":
      return IS_MAC ? "⇧" : "Shift";
    case "alt":
      return IS_MAC ? "⌥" : "Alt";
    case "enter":
      return "↵";
    case "esc":
      return "Esc";
    case "arrowup":
      return "↑";
    case "arrowdown":
      return "↓";
    case "arrowleft":
      return "←";
    case "arrowright":
      return "→";
    default:
      return token.length === 1 || /^f\d{1,2}$/.test(token) ? token.toUpperCase() : token;
  }
}

export interface ParsedCombo {
  mod: boolean;
  shift: boolean;
  alt: boolean;
  key: string; // lower-case event.key
}

// "mod+k" → { mod, key: "k" }
export function parseCombo(combo: string): ParsedCombo {
  const parts = combo.toLowerCase().split("+");
  const key = parts.pop() ?? "";
  return {
    mod: parts.includes("mod"),
    shift: parts.includes("shift"),
    alt: parts.includes("alt"),
    key,
  };
}

// Physical key of a character, so shortcuts also work on the Russian and
// Azerbaijani layouts (where the "G" key types "п" or something else)
function codeOf(key: string): string | null {
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  if (key === "/" || key === "?") return "Slash";
  if (key === "[") return "BracketLeft";
  if (key === "]") return "BracketRight";
  return null;
}

export function matches(combo: ParsedCombo, event: KeyboardEvent): boolean {
  const mod = event.ctrlKey || event.metaKey;
  if (combo.mod !== mod || combo.alt !== event.altKey) return false;
  const key = event.key.toLowerCase();
  const code = codeOf(combo.key);
  if (combo.key === "?") return key === "?" || (event.code === code && event.shiftKey);
  // Keys with a physical code: Shift must match (Shift+N is not N, Shift+/ is "?")
  if (code && event.shiftKey !== combo.shift) return false;
  if (key === combo.key) return true;
  if (combo.key === "esc" && key === "escape") return true;
  return code !== null && event.code === code;
}

// Typing in a field must never trigger a shortcut
export function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  const role = target.getAttribute("role");
  return role === "combobox" || role === "textbox" || role === "spinbutton";
}

// A modal or drawer is open: page shortcuts would act behind it
export function isOverlayOpen(): boolean {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".ant-modal-wrap, .ant-drawer-open"),
  ).some(
    (el) => getComputedStyle(el).display !== "none" && el.getClientRects().length > 0,
  );
}
