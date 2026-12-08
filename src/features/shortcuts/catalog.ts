// Every shortcut the help window lists. The handlers live where the action
// is (GlobalShortcuts, pages); this file is only the map shown to users.

// "Go to" sequences: G, then a letter. key = NavItem.key (navigation.tsx)
export const NAV_SHORTCUTS: { navKey: string; combo: string }[] = [
  { navKey: "dashboard", combo: "g d" },
  { navKey: "today", combo: "g t" },
  { navKey: "patients", combo: "g p" },
  { navKey: "appointments", combo: "g a" },
  { navKey: "lab-queue", combo: "g l" },
  { navKey: "invoices", combo: "g i" },
  { navKey: "staff", combo: "g s" },
  { navKey: "notifications", combo: "g n" },
  { navKey: "history", combo: "g h" },
  { navKey: "exports", combo: "g x" },
];

export const navShortcutFor = (navKey: string) =>
  NAV_SHORTCUTS.find((s) => s.navKey === navKey)?.combo;

export interface ShortcutEntry {
  combo: string | string[]; // several = any of them
  labelKey: string; // i18n
}

export interface ShortcutGroup {
  titleKey: string;
  entries: ShortcutEntry[];
}

export const GENERAL_SHORTCUTS: ShortcutGroup = {
  titleKey: "shortcuts.groups.general",
  entries: [
    { combo: "mod+k", labelKey: "shortcuts.items.palette" },
    { combo: "/", labelKey: "shortcuts.items.search" },
    { combo: "f1", labelKey: "shortcuts.items.helpPanel" },
    { combo: "?", labelKey: "shortcuts.items.help" },
    { combo: "[", labelKey: "shortcuts.items.sidebar" },
    { combo: "esc", labelKey: "shortcuts.items.close" },
  ],
};

export const PAGE_SHORTCUTS: ShortcutGroup = {
  titleKey: "shortcuts.groups.page",
  entries: [
    { combo: "n", labelKey: "shortcuts.items.create" },
    { combo: ["l", "d", "w"], labelKey: "shortcuts.items.views" },
    { combo: ["arrowleft", "arrowright"], labelKey: "shortcuts.items.calendarMove" },
    { combo: "t", labelKey: "shortcuts.items.calendarToday" },
  ],
};

export const PALETTE_SHORTCUTS: ShortcutGroup = {
  titleKey: "shortcuts.groups.palette",
  entries: [
    { combo: ["arrowup", "arrowdown"], labelKey: "shortcuts.items.paletteMove" },
    { combo: "enter", labelKey: "shortcuts.items.paletteOpen" },
    { combo: "esc", labelKey: "shortcuts.items.paletteClose" },
  ],
};
