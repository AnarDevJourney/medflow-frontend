import { api } from "@lib/api/client";
import i18n, { supportedLanguages, type SupportedLanguage } from "@lib/i18n";

// Portable profile file (configurations-service /configurations/profile):
// one account's UI settings, applied on another account. No ids, no usage
// data — only layout and looks.
export const PROFILE_FORMAT = "medflow-profile";
export const PROFILE_VERSION = 1;
export const MAX_PROFILE_FILE_BYTES = 256 * 1024;

export const SERVER_SECTIONS = ["theme", "sidebar", "dashboard", "tables"] as const;
export type ServerSection = (typeof SERVER_SECTIONS)[number];
export type ProfileSection = ServerSection | "client";
export const PROFILE_SECTIONS: ProfileSection[] = [...SERVER_SECTIONS, "client"];

// This browser's own choices (localStorage), carried in the file too
export interface ClientPreferences {
  language?: string;
  appointmentsView?: string;
  bodyMapMode?: string;
}

export interface ProfileFile {
  format: typeof PROFILE_FORMAT;
  version: typeof PROFILE_VERSION;
  exportedAt?: string;
  sections: {
    theme?: Record<string, unknown>;
    sidebar?: { groups?: unknown[] | null; favorites?: string[] } & Record<
      string,
      unknown
    >;
    dashboard?: { widgets?: unknown[] | null } & Record<string, unknown>;
    tables?: Record<string, unknown>[];
    client?: ClientPreferences;
  };
}

const URL = "/configurations/profile";

// Keys owned by other features (AppointmentsPage, BodyMapView, i18n)
const CLIENT_KEYS = {
  appointmentsView: { key: "medflow-appointments-view", values: ["list", "day", "week"] },
  bodyMapMode: { key: "medflow-body-map-mode", values: ["3d", "2d"] },
} as const;

function readClientPreferences(): ClientPreferences {
  const prefs: ClientPreferences = { language: i18n.resolvedLanguage };
  try {
    for (const [name, { key }] of Object.entries(CLIENT_KEYS)) {
      const value = localStorage.getItem(key);
      if (value) prefs[name as keyof typeof CLIENT_KEYS] = value;
    }
  } catch {
    // storage blocked: only the language travels
  }
  return prefs;
}

// Unknown values are ignored, so an edited file can't break a page
async function applyClientPreferences(prefs: ClientPreferences): Promise<void> {
  try {
    for (const [name, { key, values }] of Object.entries(CLIENT_KEYS)) {
      const value = prefs[name as keyof typeof CLIENT_KEYS];
      if (value && (values as readonly string[]).includes(value)) {
        localStorage.setItem(key, value);
      }
    }
  } catch {
    // storage blocked: nothing to remember
  }
  if (
    prefs.language &&
    supportedLanguages.includes(prefs.language as SupportedLanguage)
  ) {
    await i18n.changeLanguage(prefs.language);
  }
}

export async function exportProfile(): Promise<ProfileFile> {
  const { data } = await api.get<ProfileFile>(`${URL}/export`);
  return { ...data, sections: { ...data.sections, client: readClientPreferences() } };
}

// Only the chosen sections; each one replaces that part of the settings
export async function exportToFile(profile: ProfileFile, chosen: ProfileSection[]) {
  const file: ProfileFile = {
    ...profile,
    sections: Object.fromEntries(
      chosen.filter((s) => profile.sections[s]).map((s) => [s, profile.sections[s]]),
    ),
  };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = window.URL.createObjectURL(blob);
  link.download = `medflow-profile-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  window.URL.revokeObjectURL(link.href);
}

export type ParseError = "tooLarge" | "notJson" | "notProfile" | "newerVersion" | "empty";

// A first check in the browser; the server validates every value again
export async function parseProfileFile(
  file: File,
): Promise<{ profile: ProfileFile } | { error: ParseError }> {
  if (file.size > MAX_PROFILE_FILE_BYTES) return { error: "tooLarge" };
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { error: "notJson" };
  }
  const profile = data as Partial<ProfileFile> | null;
  if (
    !profile ||
    profile.format !== PROFILE_FORMAT ||
    typeof profile.sections !== "object" ||
    !profile.sections
  ) {
    return { error: "notProfile" };
  }
  if (profile.version !== PROFILE_VERSION) return { error: "newerVersion" };
  if (!PROFILE_SECTIONS.some((s) => profile.sections?.[s])) return { error: "empty" };
  return { profile: profile as ProfileFile };
}

export async function importProfile(profile: ProfileFile, chosen: ProfileSection[]) {
  const server = SERVER_SECTIONS.filter((s) => chosen.includes(s) && profile.sections[s]);
  if (server.length > 0) {
    await api.post(`${URL}/import`, {
      format: PROFILE_FORMAT,
      version: PROFILE_VERSION,
      sections: Object.fromEntries(server.map((s) => [s, profile.sections[s]])),
    });
  }
  const client = profile.sections.client;
  if (chosen.includes("client") && client) await applyClientPreferences(client);
}
