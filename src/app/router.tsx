import { lazy, type ComponentType } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import Login from "@/modules/auth/pages/Login";
import { ActivateAccount, ChangePassword } from "@/modules/auth/pages/SetPassword";
import { NotFound, ProtectedRoute, SessionBoundary } from "./guards";
import AppShell, { type RouteHandle } from "./layouts/AppShell";
import AuthLayout from "./layouts/AuthLayout";
import { workspaces } from "./workspaces";

// Pages load on demand.
const DashboardPage = lazy(() => import("@/modules/dashboard/DashboardPage"));
const Profile = lazy(() => import("@/modules/auth/pages/Profile"));
const MyPayslips = lazy(() => import("@/modules/payslips/pages/MyPayslips"));
const MyPayslipDetail = lazy(() => import("@/modules/payslips/pages/MyPayslips").then((m) => ({ default: m.MyPayslipDetail })));
const AllPayslips = lazy(() => import("@/modules/payslips/pages/AllPayslips"));
const Batches = lazy(() => import("@/modules/payslips/pages/Batches"));
const BatchDetail = lazy(() => import("@/modules/payslips/pages/BatchDetail"));
const MyLeave = lazy(() => import("@/modules/leave/pages/MyLeave"));
const ApplyLeave = lazy(() => import("@/modules/leave/pages/ApplyLeave"));
const LeaveBalance = lazy(() => import("@/modules/leave/pages/LeaveBalancePage"));
const LeaveQueue = lazy(() => import("@/modules/leave/pages/LeaveQueue"));
const LeaveTypes = lazy(() => import("@/modules/leave/pages/Setup").then((m) => ({ default: m.LeaveTypesPage })));
const Holidays = lazy(() => import("@/modules/leave/pages/Setup").then((m) => ({ default: m.HolidaysPage })));
const Employees = lazy(() => import("@/modules/staff/pages/Employees"));
const Onboarding = lazy(() => import("@/modules/staff/pages/Onboarding"));
const Departments = lazy(() => import("@/modules/staff/pages/Departments"));
const Units = lazy(() => import("@/modules/staff/pages/Units"));
const Roles = lazy(() => import("@/modules/administration/pages/Roles"));
const Permissions = lazy(() => import("@/modules/administration/pages/Permissions"));
const AuditLog = lazy(() => import("@/modules/administration/pages/AuditLog"));
const Accounts = lazy(() => import("@/modules/administration/pages/Accounts"));

function page(path: string, crumb: string, Component: ComponentType): RouteObject {
  return { path, handle: { crumb } satisfies RouteHandle, element: <Component /> };
}

const dashboardRoutes: RouteObject[] = Object.values(workspaces).map((w) => ({
  path: w.path,
  handle: { crumb: w.label, workspace: w.id } satisfies RouteHandle,
  element: <DashboardPage key={w.id} workspace={w.id} />,
}));

export const routes: RouteObject[] = [
  {
    element: <SessionBoundary />,
    children: [
      {
        path: "/auth",
        element: <AuthLayout />,
        children: [
          { path: "login", element: <Login /> },
          { path: "activate", element: <ActivateAccount /> },
        ],
      },
      // The API's current activation email points here.
      {
        element: <AuthLayout />,
        children: [{ path: "/api/v1/auth/activate", element: <ActivateAccount /> }],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/change-password", element: <ChangePassword /> },
          {
            element: <AppShell />,
            children: [
              { path: "/", element: <Navigate to={workspaces.staff.path} replace /> },
              { path: "/dashboard", element: <Navigate to={workspaces.staff.path} replace /> },
              ...dashboardRoutes,

              // Self-service: any signed-in user.
              page("/profile", "My Profile", Profile),
              page("/payslips", "My Payslips", MyPayslips),
              page("/payslips/:payslipId", "Payslip", MyPayslipDetail),
              page("/leave", "My Leave", MyLeave),
              page("/leave/apply", "Apply for Leave", ApplyLeave),
              page("/leave/balance", "Leave Balance", LeaveBalance),

              page("/payslips/all", "All Payslips", AllPayslips),
              page("/payslips/batches", "Payroll Batches", Batches),
              page("/payslips/batches/:batchId", "Payroll Batch", BatchDetail),
              page("/leave/department", "Departmental Requests", () => (
                <LeaveQueue key="review" stage="review" title="Departmental Requests" description="Applications waiting for review in your department or unit." />
              )),
              page("/leave/recommendations", "Recommendations", () => (
                <LeaveQueue key="recommendation" stage="recommendation" title="Recommendations" description="Applications waiting for your recommendation." />
              )),
              page("/leave/approvals", "Approvals", () => (
                <LeaveQueue key="approval" stage="approval" title="Leave Approvals" description="Applications waiting for approval." />
              )),
              page("/leave/records", "Leave Records", () => (
                <LeaveQueue key="records" title="Leave Records" description="All leave applications." />
              )),
              page("/leave/types", "Leave Types", LeaveTypes),
              page("/leave/holidays", "Holidays", Holidays),
              page("/staff/employees", "Employees", Employees),
              page("/staff/onboarding", "Onboarding", Onboarding),
              page("/staff/departments", "Departments", Departments),
              page("/staff/units", "Units", Units),
              page("/admin/roles", "Roles", Roles),
              page("/admin/permissions", "Permissions", Permissions),
              page("/admin/accounts", "Accounts", Accounts),
              page("/admin/audit", "Audit Log", AuditLog),

              // Old bookmarks.
              { path: "/admin", element: <Navigate to="/dashboard/admin" replace /> },
              { path: "/admin/dashboard", element: <Navigate to="/dashboard/staff" replace /> },
              { path: "/admin/departments", element: <Navigate to="/staff/departments" replace /> },
              { path: "/admin/units", element: <Navigate to="/staff/units" replace /> },
              { path: "/admin/leave-types", element: <Navigate to="/leave/types" replace /> },
              { path: "/admin/holidays", element: <Navigate to="/leave/holidays" replace /> },
              { path: "*", element: <NotFound /> },
            ],
          },
        ],
      },
    ],
  },
];

const router = createBrowserRouter(routes);

export default router;
