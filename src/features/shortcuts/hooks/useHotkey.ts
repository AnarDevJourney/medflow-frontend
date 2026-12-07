import { useEffect, useRef } from "react";
import { registerHotkey, type BindingOptions } from "../utils/registry";

interface HotkeyOptions extends BindingOptions {
  enabled?: boolean;
}

// Runs `handler` on a keyboard shortcut while the component is mounted.
// combo: "n", "?", "/", "mod+k", "arrowleft", or a sequence "g p".
// Ignored while typing in a field or behind an open modal, unless allowed.
export function useHotkey(
  combo: string,
  handler: (event: KeyboardEvent) => void,
  { enabled = true, allowInInputs, allowWithOverlay }: HotkeyOptions = {},
) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    return registerHotkey(combo, (event) => handlerRef.current(event), {
      allowInInputs,
      allowWithOverlay,
    });
  }, [combo, enabled, allowInInputs, allowWithOverlay]);
}
