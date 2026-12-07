import {
  AuditOutlined,
  CalendarOutlined,
  CompassOutlined,
  ExperimentOutlined,
  FieldTimeOutlined,
  FileTextOutlined,
  IdcardOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
  SolutionOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { PermissionCheck } from "@features/permissions/hooks/usePermissions";
import { PATHS } from "@router/paths";

// The help topics: one per complex module. This file is the language-neutral
// map (sections, pages, permissions, links); the texts live in content/<lang>.ts
// and are loaded only when the help panel opens.
//
// Adding a topic: a key here with its section ids, an entry in HELP_TOPICS,
// `help.topics.<id>` in the locale JSONs and the texts in every content file
// (TypeScript reports a missing one).
export const HELP_SECTIONS = {
  start: ["layout", "find", "help"],
  today: ["queue", "visit", "statuses"],
  patients: ["search", "register", "duplicates", "deactivate"],
  patientProfile: ["header", "clinical", "medical", "documents"],
  appointments: ["book", "views", "calendar", "change", "checkIn", "statuses"],
  encounter: ["notes", "vitals", "diagnoses", "bodyMap", "lab", "close"],
  prescriptions: ["write", "allergy", "print"],
  labQueue: ["board", "collect", "result", "report"],
  invoices: ["flow", "draft", "issue", "pay", "split", "cancel"],
  prices: ["list", "edit", "add"],
  staff: ["directory", "invite", "manage"],
  schedules: ["week", "timeOff"],
  permissions: ["matrix", "save"],
} as const;

export type HelpTopicId = keyof typeof HELP_SECTIONS;
export type HelpSectionId<T extends HelpTopicId = HelpTopicId> =
  (typeof HELP_SECTIONS)[T][number];

export type HelpGroup = "start" | "clinical" | "desk" | "finance" | "admin";
export const HELP_GROUPS: HelpGroup[] = ["start", "clinical", "desk", "finance", "admin"];

export interface HelpTopicMeta {
  id: HelpTopicId;
  group: HelpGroup;
  icon: ReactNode;
  // Pages (react-router patterns) this topic explains; the first topic whose
  // pattern matches the current page opens with the panel
  routes: string[];
  // Who sees the topic (any of them); none = everyone
  permission?: PermissionCheck;
  // Shortcuts shown under the topic: combo + `shortcuts.items.*` label
  shortcuts?: { combo: string | string[]; labelKey: string }[];
  related?: HelpTopicId[];
}

export const HELP_TOPICS: HelpTopicMeta[] = [
  {
    id: "start",
    group: "start",
    icon: <CompassOutlined />,
    routes: [PATHS.home, PATHS.profile, PATHS.notifications],
    shortcuts: [
      { combo: "mod+k", labelKey: "shortcuts.items.palette" },
      { combo: "/", labelKey: "shortcuts.items.search" },
      { combo: "f1", labelKey: "shortcuts.items.helpPanel" },
      { combo: "?", labelKey: "shortcuts.items.help" },
      { combo: "[", labelKey: "shortcuts.items.sidebar" },
    ],
    related: ["patients", "appointments"],
  },
  {
    id: "today",
    group: "clinical",
    icon: <FieldTimeOutlined />,
    routes: [PATHS.today],
    permission: "encounters.manage",
    related: ["encounter", "appointments"],
  },
  {
    id: "encounter",
    group: "clinical",
    icon: <MedicineBoxOutlined />,
    routes: [PATHS.encounter],
    permission: ["encounters.manage", "encounters.read"],
    related: ["prescriptions", "labQueue", "patientProfile"],
  },
  {
    id: "prescriptions",
    group: "clinical",
    icon: <SolutionOutlined />,
    routes: [],
    permission: ["encounters.manage", "encounters.read"],
    related: ["encounter", "patientProfile"],
  },
  {
    id: "labQueue",
    group: "clinical",
    icon: <ExperimentOutlined />,
    routes: [PATHS.labQueue],
    permission: "lab.process",
    related: ["encounter"],
  },
  {
    id: "patients",
    group: "desk",
    icon: <UserOutlined />,
    routes: [PATHS.patients],
    permission: "patients.read",
    shortcuts: [
      { combo: "n", labelKey: "shortcuts.items.create" },
      { combo: "/", labelKey: "shortcuts.items.search" },
    ],
    related: ["patientProfile", "appointments"],
  },
  {
    id: "patientProfile",
    group: "desk",
    icon: <IdcardOutlined />,
    routes: [PATHS.patient],
    permission: "patients.read",
    related: ["patients", "encounter", "appointments"],
  },
  {
    id: "appointments",
    group: "desk",
    icon: <CalendarOutlined />,
    routes: [PATHS.appointments],
    permission: "appointments.read",
    shortcuts: [
      { combo: "n", labelKey: "shortcuts.items.create" },
      { combo: ["l", "d", "w"], labelKey: "shortcuts.items.views" },
      { combo: ["arrowleft", "arrowright"], labelKey: "shortcuts.items.calendarMove" },
      { combo: "t", labelKey: "shortcuts.items.calendarToday" },
    ],
    related: ["patients", "today", "schedules"],
  },
  {
    id: "invoices",
    group: "finance",
    icon: <FileTextOutlined />,
    routes: [PATHS.invoices],
    permission: "invoices.read",
    related: ["prices"],
  },
  {
    id: "prices",
    group: "finance",
    icon: <TagsOutlined />,
    routes: [PATHS.prices],
    permission: "prices.read",
    related: ["invoices"],
  },
  {
    id: "staff",
    group: "admin",
    icon: <TeamOutlined />,
    routes: [PATHS.staff, PATHS.staffMember],
    permission: "staff.read",
    shortcuts: [{ combo: "n", labelKey: "shortcuts.items.create" }],
    related: ["schedules", "permissions"],
  },
  {
    id: "schedules",
    group: "admin",
    icon: <ScheduleOutlined />,
    routes: [PATHS.staffSchedule],
    permission: "staff.read",
    related: ["staff", "appointments"],
  },
  {
    id: "permissions",
    group: "admin",
    icon: <SafetyCertificateOutlined />,
    routes: [PATHS.permissions],
    permission: ["permissions.read", "permissions.manage"],
    related: ["staff"],
  },
];

export const HELP_TOPIC_BY_ID = new Map(HELP_TOPICS.map((topic) => [topic.id, topic]));

// Icon for a group heading in the topic list
export const HELP_GROUP_ICON: Record<HelpGroup, ReactNode> = {
  start: <CompassOutlined />,
  clinical: <MedicineBoxOutlined />,
  desk: <CalendarOutlined />,
  finance: <FileTextOutlined />,
  admin: <AuditOutlined />,
};

// ---- Texts (content/<lang>.ts) ----

// Inline markup inside every text: **Button label** = bold, [[mod+k]] = keycaps
export interface HelpSection {
  title: string;
  intro?: string;
  steps?: string[]; // numbered "how to"
  points?: string[]; // bullets
  note?: { tone: "info" | "warning"; text: string };
}

export interface HelpTopicContent<S extends string = string> {
  summary: string;
  keywords?: string; // extra words for the search (synonyms)
  sections: Record<S, HelpSection>;
  tips?: string[];
}

export type HelpContent = {
  [T in HelpTopicId]: HelpTopicContent<HelpSectionId<T>>;
};

// ---- Hints (phase 2): small ⓘ next to a complex spot ----
// Short text in the locale JSON (`help.hints.<id>.title/text`, available at
// once); "Read more" opens the panel at `topic` / `section`.
export const HELP_HINTS = {
  visitNotes: { topic: "encounter", section: "notes" },
  vitals: { topic: "encounter", section: "vitals" },
  bodyMap: { topic: "encounter", section: "bodyMap" },
  diagnoses: { topic: "encounter", section: "diagnoses" },
  labOrders: { topic: "encounter", section: "lab" },
  closeVisit: { topic: "encounter", section: "close" },
  prescriptions: { topic: "prescriptions", section: "write" },
  allergyWarning: { topic: "prescriptions", section: "allergy" },
  slots: { topic: "appointments", section: "book" },
  similarPatients: { topic: "patients", section: "duplicates" },
  allergies: { topic: "patientProfile", section: "clinical" },
  labResult: { topic: "labQueue", section: "result" },
  splitPayment: { topic: "invoices", section: "split" },
  invoiceDraft: { topic: "invoices", section: "draft" },
  schedule: { topic: "schedules", section: "week" },
  permissions: { topic: "permissions", section: "save" },
} as const satisfies Record<string, { topic: HelpTopicId; section: HelpSectionId }>;

export type HelpHintId = keyof typeof HELP_HINTS;

// ---- Guided tours (phase 3) ----
// A tour walks through a page's main areas. Each step points at an element:
// `selector` (usually [data-tour="…"]), optionally widened to `closest`.
// Steps whose element is missing or hidden (another role, another view) are
// skipped. Texts: tours/<lang>.ts, typed by the step ids below.
export interface TourStepMeta {
  selector: string;
  closest?: string;
  placement?: "top" | "bottom" | "left" | "right" | "bottomLeft" | "bottomRight";
}

const pageSearch: TourStepMeta = {
  selector: "input[data-page-search]",
  closest: ".ant-input-affix-wrapper",
};

export const HELP_TOURS = {
  start: {
    sidebar: { selector: '[data-tour="sidebar"]', placement: "right" },
    search: { selector: '[data-tour="header-search"]', placement: "bottomLeft" },
    help: { selector: '[data-tour="help-button"]', placement: "bottom" },
    notifications: { selector: '[data-tour="notifications"]', placement: "bottom" },
    account: { selector: '[data-tour="account"]', placement: "bottomRight" },
  },
  appointments: {
    views: { selector: '[data-tour="appointments-views"]', placement: "bottom" },
    book: { selector: '[data-tour="appointments-book"]', placement: "bottomRight" },
    calendar: { selector: '[data-tour="appointments-calendar"]', placement: "top" },
    search: pageSearch,
  },
  encounter: {
    allergies: { selector: '[data-tour="allergy-banner"]', placement: "bottom" },
    notes: { selector: '[data-tour="encounter-notes"]', placement: "right" },
    vitals: { selector: '[data-tour="encounter-vitals"]', placement: "right" },
    bodyMap: { selector: '[data-tour="encounter-bodyMap"]', placement: "right" },
    diagnoses: { selector: '[data-tour="encounter-diagnoses"]', placement: "right" },
    prescriptions: {
      selector: '[data-tour="encounter-prescriptions"]',
      placement: "right",
    },
    lab: { selector: '[data-tour="encounter-lab"]', placement: "right" },
    close: { selector: '[data-tour="encounter-close"]', placement: "bottomRight" },
  },
  labQueue: {
    department: { selector: '[data-tour="lab-department"]', placement: "bottomRight" },
    ordered: {
      selector: '[data-column="ordered"]',
      closest: "section",
      placement: "right",
    },
    collected: {
      selector: '[data-column="collected"]',
      closest: "section",
      placement: "bottom",
    },
    done: { selector: '[data-column="done"]', closest: "section", placement: "left" },
  },
  patients: {
    search: pageSearch,
    register: { selector: '[data-tour="patients-register"]', placement: "bottomRight" },
  },
  patientProfile: {
    allergies: { selector: '[data-tour="allergy-banner"]', placement: "bottom" },
    hero: { selector: '[data-tour="patient-hero"]', placement: "bottom" },
    tabs: { selector: '[data-tour="patient-tabs"] .ant-tabs-nav', placement: "bottom" },
  },
  invoices: {
    tabs: { selector: '[data-tour="invoice-tabs"]', placement: "bottom" },
    search: pageSearch,
  },
} as const satisfies Partial<Record<HelpTopicId, Record<string, TourStepMeta>>>;

export type HelpTourId = keyof typeof HELP_TOURS;
export type HelpTourStepId<T extends HelpTourId> = keyof (typeof HELP_TOURS)[T] & string;

export const hasTour = (topic: HelpTopicId): topic is HelpTourId => topic in HELP_TOURS;

export type HelpTours = {
  [T in HelpTourId]: Record<HelpTourStepId<T>, { title: string; text: string }>;
};
