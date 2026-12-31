import {
  // CalendarCheck,
  // CalendarDays,
  // CalendarPlus,
  FileText,
  // Gauge,
  ReceiptText,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Principal } from "@/access/types";

export interface NavItem {
  label: string;
  to?: string;
  icon?: LucideIcon;
  children?: NavItem[];
}

/** Self-service: available to every signed-in user. */
export const selfServiceNav: NavItem[] = [
  // { label: "My Leave", to: "/leave", icon: CalendarCheck },
  // { label: "Apply for Leave", to: "/leave/apply", icon: CalendarPlus },
  // { label: "Leave Balance", to: "/leave/balance", icon: Gauge },
  { label: "My Payslips", to: "/payslips", icon: ReceiptText },
  { label: "My Profile", to: "/profile", icon: UserRound },
];

/** Shared modules. The API enforces access when their pages or actions are used. */
export const managementNav: NavItem[] = [
  // {
  //   label: "Leave Management",
  //   icon: CalendarDays,
  //   children: [
  //     { label: "Departmental Requests", to: "/leave/department" },
  //     { label: "Recommendations", to: "/leave/recommendations" },
  //     { label: "Approvals", to: "/leave/approvals" },
  //     { label: "Leave Records", to: "/leave/records" },
  //     { label: "Leave Types", to: "/leave/types" },
  //     { label: "Holidays", to: "/leave/holidays" },
  //   ],
  // },
  {
    label: "Payroll",
    icon: FileText,
    children: [
      { label: "Payroll Batches", to: "/payslips/batches" },
      { label: "All Payslips", to: "/payslips/all" },
    ],
  },
  {
    label: "Staff Management",
    icon: Users,
    children: [
      { label: "Employees", to: "/staff/employees" },
      { label: "Onboarding", to: "/staff/onboarding" },
      { label: "Departments", to: "/staff/departments" },
      { label: "Units", to: "/staff/units" },
    ],
  },
  {
    label: "Access Control",
    icon: ShieldCheck,
    children: [
      { label: "Roles", to: "/admin/roles" },
      { label: "Permissions", to: "/admin/permissions" },
      { label: "Accounts", to: "/admin/accounts" },
      // { label: "Audit Log", to: "/admin/audit" },
    ],
  },
];

export function hasManagementAccess(user: Principal | null): boolean {
  if (!user) return false;
  if (user.is_superuser) return true;
  return user.role_names.some((role) => role !== "staff");
}
