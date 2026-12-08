import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@components/layout/AppLayout";
import { NAV_ITEMS, permissionFor } from "@components/layout/navigation";
import { AcceptInvitePage } from "@features/auth/pages/AcceptInvitePage";
import { ForgotPasswordPage } from "@features/auth/pages/ForgotPasswordPage";
import { LoginPage } from "@features/auth/pages/LoginPage";
import { ResetPasswordPage } from "@features/auth/pages/ResetPasswordPage";
import { AppointmentsPage } from "@features/appointments/pages/AppointmentsPage";
import { TodayPage } from "@features/appointments/pages/TodayPage";
import { InvoicesPage } from "@features/billing/pages/InvoicesPage";
import { PricesPage } from "@features/billing/pages/PricesPage";
import { ComingSoonPage } from "@features/coming-soon/pages/ComingSoonPage";
import { LabQueuePage } from "@features/lab/pages/LabQueuePage";
import { DashboardPage } from "@features/dashboard/pages/DashboardPage";
import { DepartmentsPage } from "@features/departments/pages/DepartmentsPage";
import { Icd10CatalogPage } from "@features/icd10/pages/Icd10CatalogPage";
import { EncounterPage } from "@features/encounters/pages/EncounterPage";
import { FilesDemoPage } from "@features/dev/pages/FilesDemoPage";
import { TableDemoPage } from "@features/dev/pages/TableDemoPage";
import { NotFoundPage } from "@features/errors/pages/NotFoundPage";
import { ExportsPage } from "@features/exports/pages/ExportsPage";
import { HistoryPage } from "@features/history/pages/HistoryPage";
import { NotificationsPage } from "@features/notifications/pages/NotificationsPage";
import { PatientDetailPage } from "@features/patients/pages/PatientDetailPage";
import { PatientsPage } from "@features/patients/pages/PatientsPage";
import { PermissionsPage } from "@features/permissions/pages/PermissionsPage";
import { ProfilePage } from "@features/profile/pages/ProfilePage";
import { SchedulePage } from "@features/schedules/pages/SchedulePage";
import { StaffDetailPage } from "@features/staff/pages/StaffDetailPage";
import { StaffPage } from "@features/staff/pages/StaffPage";
import { PATHS } from "./paths";
import { PublicOnly } from "./PublicOnly";
import { RequireAuth } from "./RequireAuth";
import { RequirePermission } from "./RequirePermission";

// Pages that exist; every other nav entry shows its "coming soon" page
const BUILT = new Set([
  "dashboard",
  "notifications",
  "patients",
  "appointments",
  "today",
  "staff",
  "departments",
  "history",
  "permissions",
  "icd10",
  "lab-queue",
  "prices",
  "invoices",
  "exports",
]);

// Signed-in pages need the same permission as their nav entry (and the backend)
const gated = (key: string, element: React.ReactNode) => (
  <RequirePermission permission={permissionFor(key)}>{element}</RequirePermission>
);

export const router = createBrowserRouter([
  // Public — email links point to accept-invite and reset-password
  {
    path: PATHS.login,
    element: (
      <PublicOnly>
        <LoginPage />
      </PublicOnly>
    ),
  },
  {
    path: PATHS.forgotPassword,
    element: (
      <PublicOnly>
        <ForgotPasswordPage />
      </PublicOnly>
    ),
  },
  { path: PATHS.acceptInvite, element: <AcceptInvitePage /> },
  { path: PATHS.resetPassword, element: <ResetPasswordPage /> },

  {
    path: PATHS.home,
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: PATHS.profile, element: <ProfilePage /> },
      { path: PATHS.notifications, element: <NotificationsPage /> },
      { path: PATHS.patients, element: gated("patients", <PatientsPage />) },
      { path: PATHS.patient, element: gated("patients", <PatientDetailPage />) },
      { path: PATHS.today, element: gated("today", <TodayPage />) },
      { path: PATHS.labQueue, element: gated("lab-queue", <LabQueuePage />) },
      {
        path: PATHS.encounter,
        element: (
          <RequirePermission permission="encounters.read">
            <EncounterPage />
          </RequirePermission>
        ),
      },
      {
        path: PATHS.appointments,
        element: gated("appointments", <AppointmentsPage />),
      },
      { path: PATHS.staff, element: gated("staff", <StaffPage />) },
      { path: PATHS.staffMember, element: gated("staff", <StaffDetailPage />) },
      {
        path: PATHS.staffSchedule,
        element: (
          <RequirePermission permission={["schedules.read", "schedules.read_own"]}>
            <SchedulePage />
          </RequirePermission>
        ),
      },
      { path: PATHS.departments, element: gated("departments", <DepartmentsPage />) },
      { path: PATHS.history, element: gated("history", <HistoryPage />) },
      { path: PATHS.exports, element: gated("exports", <ExportsPage />) },
      { path: PATHS.permissions, element: gated("permissions", <PermissionsPage />) },
      { path: PATHS.icd10, element: gated("icd10", <Icd10CatalogPage />) },
      { path: PATHS.prices, element: gated("prices", <PricesPage />) },
      { path: PATHS.invoices, element: gated("invoices", <InvoicesPage />) },
      ...NAV_ITEMS.filter((item) => !BUILT.has(item.key)).map((item) => ({
        path: item.path,
        element: gated(item.key, <ComingSoonPage />),
      })),
      // Component playgrounds — not part of production builds
      ...(import.meta.env.DEV
        ? [
            { path: PATHS.devTable, element: <TableDemoPage /> },
            { path: PATHS.devFiles, element: <FilesDemoPage /> },
          ]
        : []),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
