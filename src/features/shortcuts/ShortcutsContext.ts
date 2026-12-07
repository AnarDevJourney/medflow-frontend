import { createContext, useContext } from "react";

export interface ShortcutsApi {
  openPalette: () => void;
  openHelp: () => void;
}

export const ShortcutsContext = createContext<ShortcutsApi>({
  openPalette: () => {},
  openHelp: () => {},
});

// Open the command palette / the shortcuts window from anywhere
export const useShortcuts = () => useContext(ShortcutsContext);
