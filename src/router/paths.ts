// Every route of the app in one place — links and redirects import these
// instead of repeating string literals. Each module adds its paths here.
export const PATHS = {
  // public (auth) pages — the email links point to accept-invite / reset-password
  login: "/login",
  acceptInvite: "/accept-invite",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",

  home: "/",
  profile: "/profile",
  today: "/today",
  patients: "/patients",
  patient: "/patients/:id",
  appointments: "/appointments",
  encounter: "/encounters/:id",
  labQueue: "/lab-queue",
  invoices: "/invoices",
  prices: "/settings/prices",
  staff: "/staff",
  staffMember: "/staff/:userId",
  staffSchedule: "/staff/:userId/schedule",
  departments: "/settings/departments",
  permissions: "/settings/permissions",
  icd10: "/settings/diagnoses",
  history: "/history",
  notifications: "/notifications",
  exports: "/exports",
  devTable: "/dev/table", // dev builds only
  devFiles: "/dev/files", // dev builds only
} as const;

// One patient's profile
export const patientPath = (id: string) => `/patients/${id}`;

// One visit (encounter)
export const encounterPath = (id: string) => `/encounters/${id}`;

// One person's page
export const staffMemberPath = (userId: string) => `/staff/${userId}`;

// A doctor's weekly schedule page
export const staffSchedulePath = (userId: string) => `/staff/${userId}/schedule`;
