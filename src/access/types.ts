export type Permission = `${string}:${string}`;

export interface RoleAssignment {
  role: string;
  department_id: number | null;
  unit_id: number | null;
  permissions: Permission[];
}

export interface WorkspaceGrant {
  slug: string;
  name: string;
  description: string | null;
  icon_key: string;
  display_order: number;
}

/** What `can()` needs to know about a user. */
export interface Principal {
  is_superuser: boolean;
  role_names: string[];
  permission_names: string[];
  /** Proposed backend field. Absent until the API sends scoped assignments. */
  role_assignments?: RoleAssignment[];
  workspaces?: WorkspaceGrant[];
}

export interface AccessRule {
  anyPermission?: Permission[];
  /** Only to mirror backend routes that demand a role as well as a permission. */
  anyRole?: string[];
}

/** One rule, or several of which any one is enough. */
export type Access = AccessRule | AccessRule[];
