import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { NAV_ITEMS } from "@components/layout/navigation";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useCan } from "@features/permissions/hooks/usePermissions";
import {
  useSidebarSettings,
  useSidebarSettingsActions,
} from "@features/sidebar/hooks/useSidebarSettings";
import { NAV_SHORTCUTS } from "../catalog";
import { useHotkey } from "../hooks/useHotkey";
import { ShortcutsContext } from "../ShortcutsContext";
import { markTipSeen } from "../utils/tip";
import { CommandPalette } from "./CommandPalette";
import { ShortcutsModal } from "./ShortcutsModal";

const navByKey = new Map(NAV_ITEMS.map((item) => [item.key, item]));

// The first visible page search box (SearchInput marks itself), outside dialogs
function pageSearchInput(): HTMLInputElement | null {
  return (
    Array.from(
      document.querySelectorAll<HTMLInputElement>("input[data-page-search]"),
    ).find(
      (input) => input.getClientRects().length > 0 && !input.closest(".ant-modal-wrap"),
    ) ?? null
  );
}

// App-wide shortcuts + the command palette and the shortcuts window.
// Mounted once in AppLayout; pages add their own with useHotkey.
export function ShortcutsProvider({
  children,
  onAppearance,
}: {
  children: ReactNode;
  onAppearance: () => void;
}) {
  const navigate = useNavigate();
  const can = useCan();
  const { data: user } = useCurrentUser();
  const { settings } = useSidebarSettings(user?.id);
  const sidebar = useSidebarSettingsActions(user?.id);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const openPalette = useCallback(() => {
    markTipSeen();
    setHelpOpen(false);
    setPaletteOpen(true);
  }, []);
  const openHelp = useCallback(() => {
    markTipSeen();
    setPaletteOpen(false);
    setHelpOpen(true);
  }, []);
  const api = useMemo(() => ({ openPalette, openHelp }), [openPalette, openHelp]);

  useHotkey("mod+k", () => (paletteOpen ? setPaletteOpen(false) : openPalette()), {
    allowInInputs: true,
    allowWithOverlay: paletteOpen,
  });
  useHotkey("?", openHelp);
  useHotkey("/", () => {
    const input = pageSearchInput();
    if (input) {
      input.focus();
      input.select();
    } else openPalette();
  });
  useHotkey("[", () => {
    if (settings) sidebar.update({ collapsed: !settings.collapsed });
  });

  return (
    <ShortcutsContext.Provider value={api}>
      {NAV_SHORTCUTS.map(({ navKey, combo }) => {
        const item = navByKey.get(navKey);
        return item && can(item.permission) ? (
          <NavHotkey
            key={navKey}
            combo={combo}
            onPress={() => void navigate(item.path)}
          />
        ) : null;
      })}
      {children}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onAppearance={onAppearance}
        onHelp={openHelp}
      />
      <ShortcutsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </ShortcutsContext.Provider>
  );
}

function NavHotkey({ combo, onPress }: { combo: string; onPress: () => void }) {
  useHotkey(combo, onPress);
  return null;
}
