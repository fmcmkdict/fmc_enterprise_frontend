import { Banknote, Building2, Home, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import type { Principal } from "@/access/types";

export type WorkspaceId = "staff" | "department" | "hr" | "finance" | "admin";

export interface Workspace {
  id: WorkspaceId;
  label: string;
  path: `/dashboard/${string}`;
  icon: LucideIcon;
  displayOrder: number;
}

/** A workspace is a landing page and a set of links. It grants nothing. */
export const workspaces: Record<WorkspaceId, Workspace> = {
  staff: { id: "staff", label: "Staff Dashboard", path: "/dashboard/staff", icon: Home, displayOrder: 1 },
  department: {
    id: "department",
    label: "Department Dashboard",
    path: "/dashboard/department",
    icon: Building2,
    displayOrder: 2,
  },
  hr: {
    id: "hr",
    label: "HR Dashboard",
    path: "/dashboard/hr",
    icon: Users,
    displayOrder: 3,
  },
  finance: {
    id: "finance",
    label: "Finance Dashboard",
    path: "/dashboard/finance",
    icon: Banknote,
    displayOrder: 4,
  },
  admin: {
    id: "admin",
    label: "Setup",
    path: "/dashboard/admin",
    icon: ShieldCheck,
    displayOrder: 5,
  },
};

const workspaceBySlug: Record<string, WorkspaceId> = {
  staff: "staff",
  department: "department",
  hr: "hr",
  finance: "finance",
  admin: "admin",
  setup: "admin",
};

const workspaceIcons: Record<string, LucideIcon> = {
  person: Home,
  people: Users,
  settings: Settings,
};

export function availableWorkspaces(user: Principal | null) {
  if (!user) return [];

  const available = new Map<WorkspaceId, Workspace>();
  const grants = [...(user.workspaces ?? [])].sort((a, b) => a.display_order - b.display_order);
  for (const grant of grants) {
    const id = workspaceBySlug[grant.slug];
    if (!id || available.has(id)) continue;
    const base = workspaces[id];
    available.set(id, {
      ...base,
      label: grant.name,
      icon: workspaceIcons[grant.icon_key] ?? base.icon,
      displayOrder: grant.display_order,
    });
  }

  if (!available.has("staff")) available.set("staff", workspaces.staff);
  return [...available.values()].sort((a, b) => a.displayOrder - b.displayOrder);
}
