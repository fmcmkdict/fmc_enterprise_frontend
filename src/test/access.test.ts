import { describe, expect, it } from "vitest";
import { can } from "@/access/can";
import { rules } from "@/access/rules";
import { hasManagementAccess, managementNav } from "@/app/navigation";
import { availableWorkspaces } from "@/app/workspaces";
import { createTestFixtures } from "./mockApi";
import { safeReturnPath } from "@/modules/auth/returnPath";
import { isOwnUploadBlocked } from "@/modules/payslips/workflow";

const { users } = createTestFixtures();
const user = (permissions: string[], roles = ["staff"]) => ({ is_superuser: false, role_names: roles, permission_names: permissions });
const ids = (u: Parameters<typeof availableWorkspaces>[0]) => availableWorkspaces(u).map((w) => w.id);
const grant = (slug: string, name: string, display_order: number, icon_key = "person") => ({
  slug, name, description: null, display_order, icon_key,
});

describe("can", () => {
  it("allows any signed-in user when there is no rule, and nobody when signed out", () => {
    expect(can(user([]))).toBe(true);
    expect(can(null)).toBe(false);
  });
  it("treats payslip:manage as every payslip permission, but nothing else", () => {
    expect(can(user(["payslip:manage"]), rules.payroll.publish)).toBe(true);
    expect(can(user(["payslip:manage"]), rules.leave.manage)).toBe(false);
  });
  it("needs both the role and the permission where the API does", () => {
    expect(can(user(["user:manage"]), rules.admin.rbac)).toBe(false);
    expect(can(user([], ["system_admin"]), rules.admin.rbac)).toBe(false);
    expect(can(user(["user:manage"], ["system_admin"]), rules.admin.rbac)).toBe(true);
  });
  it("lets superusers through", () => {
    expect(can({ ...user([]), is_superuser: true }, rules.admin.rbac)).toBe(true);
  });
});

describe("workspaces and navigation", () => {
  it.each([
    ["staff", ["staff"]],
    ["hod", ["staff", "department"]],
    ["hr", ["staff", "hr"]],
    ["preparer", ["staff", "finance"]],
    ["approver", ["staff", "finance"]],
    ["admin", ["staff", "hr", "admin"]],
  ] as const)("%s gets the expected workspaces", (name, expected) => {
    expect(ids(users[name])).toEqual(expected);
  });
  it("uses the API workspace list rather than inferring access from permissions", () => {
    const principal = {
      ...user(["payslip:view_all", "user:manage"], ["staff", "system_admin"]),
      workspaces: [grant("staff", "Staff", 1), grant("finance", "Finance", 2)],
    };
    expect(ids(principal)).toEqual(["staff", "finance"]);
  });
  it("always includes Staff and maps API setup to the Administration route", () => {
    const principal = {
      ...user([]),
      workspaces: [grant("setup", "Setup", 4, "settings"), grant("other", "Other", 2)],
    };
    expect(availableWorkspaces(principal).map(({ id, label }) => [id, label])).toEqual([
      ["staff", "Staff Dashboard"],
      ["admin", "Setup"],
    ]);
  });
  it("shows every management group and child in the navigation definition", () => {
    expect(managementNav.map(({ label, children }) => [label, children?.length])).toEqual([
      ["Leave Management", 6],
      ["Payroll", 2],
      ["Staff Management", 4],
      ["Access Control", 3],
    ]);
  });
  it("shows management only to users who are not staff-only", () => {
    expect(hasManagementAccess(user([], ["staff"]) as Parameters<typeof hasManagementAccess>[0])).toBe(false);
    expect(hasManagementAccess(user([], ["staff", "hod"]) as Parameters<typeof hasManagementAccess>[0])).toBe(true);
    expect(hasManagementAccess({ ...user([]), is_superuser: true })).toBe(true);
  });
});

describe("safeReturnPath", () => {
  it("keeps in-app paths and rejects everything else", () => {
    expect(safeReturnPath("/payslips/p-1?x=1")).toBe("/payslips/p-1?x=1");
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/auth/login", undefined]) {
      expect(safeReturnPath(bad)).toBe("/dashboard/staff");
    }
  });
});

describe("separation of duties", () => {
  const batch = { uploaded_by_id: 1 };
  it("blocks the uploader, even with payslip:manage", () => {
    expect(isOwnUploadBlocked({ id: 1, ...user(["payslip:manage"]) }, batch)).toBe(true);
  });
  it("allows another officer, or an explicit override", () => {
    expect(isOwnUploadBlocked({ id: 2, ...user([]) }, batch)).toBe(false);
    expect(isOwnUploadBlocked({ id: 1, ...user(["payslip:approve_own"]) }, batch)).toBe(false);
  });
});
