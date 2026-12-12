# Multi-Workspace Dashboard and Navigation: Implementation Plan

FMC Makurdi Staff Leave and Payslip Management. Status: **approved; frontend implemented 8 December 2026**. The findings below describe the code as it was before that work. See `backend-contract.md` for what the API still needs. Departures from the plan: a demo adapter replaces MSW, and the Playwright suite is not written.

**Basis.** Read from source on branch `dashboard-layout` (`lma-client`) and from the FastAPI project at `C:\LonaxDev\projects\alis-api`, assumed to be this app's backend (cookie names, `/users/me` shape and CORS origin all match). The backend was not run and its database was not queried.

## Summary

1. **The FastAPI backend has no leave module.** No leave types, applications, balances, holidays or approvals. Leave work in the frontend is blocked until that backend exists.
2. **Several frontend pages call endpoints that do not exist** in FastAPI: Departments, Units, Leave Types, Holidays.
3. **Nothing is role- or permission-aware yet.** Every login lands on `/admin/dashboard`, and any signed-in user can open any route.
4. **Organizational scope is not modelled.** `user_roles` is only `(user_id, role_id)`, and departments and units have no head.
5. **Some backend security gaps should be fixed first** (section I).
6. **Payslips are ready to integrate.** The backend API is substantial and the frontend has none of it.

---

## A. Existing Architecture Assessment

### Folder structure

Organized by technical type, with pages split by role.

```text
src/
├── api/api.ts              Axios instance and 401 refresh
├── components/             app-sidebar, nav-*, team-switcher (unused)
│   ├── layout/             dev-* (live sidebar), Dashboard* (placeholder shell)
│   └── ui/                 shadcn primitives
├── context/UserContext.tsx
├── hooks/                  query hooks, three empty files in auth/
├── layouts/                eight layouts, mostly identical
├── lib/                    queryClient, utils
├── pages/{admin,auth,developer,employee,hod,hr,manager,unit-head,...}/
├── routes/                 router, ProtectedRoute
├── services/               one folder per resource
└── types/
```

### Authentication

| Area | Current behavior |
|---|---|
| Login | `POST /api/v1/auth/login` with username and password. JWTs are set as HttpOnly cookies (access 60 min, refresh 7 days). |
| Session check | `GET /api/v1/users/me`. There is no `/auth/me`. |
| Refresh | Single-flight refresh and replay on 401 in `src/api/api.ts`. Works well. |
| CSRF | Backend rejects state-changing requests from untrusted origins. |
| State | `UserContext` holds the user in `useState`, fetched once. |

Problems found:

- `UserProvider` is mounted twice (`ProtectedLayout` and `DeveloperLayout`), so there are two `/users/me` calls and two user states.
- Logout does not clear the TanStack Query cache. On a shared computer the next user can be shown the previous user's cached data.
- No page for account activation or forced password change, although the backend requires both. A user with `must_change_password` gets 403 on every other route. The login page links to `/auth/forgot-password`, which does not exist.
- `Login.tsx` always navigates to `/admin/dashboard`. The intended destination is not preserved.

### RBAC

**Backend, existing:**

- Many-to-many users ↔ roles ↔ permissions. Multiple roles are already supported.
- Permissions are the union over all roles. `is_superuser` bypasses every check.
- The user is reloaded from the database on each request, so role changes apply immediately on the server.
- `/users/me` returns `roles[]` (with permissions), `role_names`, `permission_names`, `is_superuser`, `must_change_password`. It does **not** return `department_id`, `unit_id` or a full name.
- Many routes require a **role name and a permission** (`require_role_and_permission`): registration, RBAC admin, role assignment, departments, units, onboarding.
- Permissions defined or checked in code: `user:manage`, `department:{manage,create,view,update}`, 15 `payslip:*`, and sample `todo:*`.
- Role names referenced in code: `staff`, `system_admin`, `hr_admin`, `hr_officer`, `super_admin`. No HOD, Unit Head or Finance role appears, and the repository has no role seed script.

**Frontend:** the `User` type includes roles and permissions, but nothing reads them.

### Dashboards and sidebar

- `DeveloperLayout` (used for `/admin` and `/developer`) with `dev-sidebar.tsx` is the real shell: collapsible, icon mode, mobile sheet. Menu is hardcoded, many links are `#`, one points at an API path (`/api/v1/rbac/roles`), and there is no active state.
- `dev-user.tsx` reads `user.full_name` and `user.avatar`, which do not exist. This is 2 TypeScript errors, so `npm run build` fails today.
- `DashboardSidebar.tsx` (HR, HOD, manager, employee, unit head layouts) is a placeholder showing "John Doe" and links to routes that do not exist.
- `components/app-sidebar.tsx`, `nav-main.tsx`, `nav-projects.tsx`, `nav-user.tsx`, `team-switcher.tsx` are only referenced by each other.
- Dashboard pages are one-line placeholders.

### Routing

`createBrowserRouter` with role-named trees (`/hr`, `/hod`, `/manager`, ...). `/` always redirects to login. Only authentication is checked. No 403 page, 404 page, error boundary or lazy loading.

### TanStack Query and Axios

Sensible defaults (no 4xx retry, no mutation retry). Gaps: 10 s global timeout (too short for a 50 MB payroll upload), inconsistent query keys, three overlapping department hook files (`useDept.ts`, `useDepartments.ts`, and a stray delete hook), no shared error mapping.

### Endpoint mismatches

| Frontend calls | FastAPI provides |
|---|---|
| `api/depts/` | `/api/v1/department` (no delete; no `type` field) |
| `api/units/` | `/api/v1/units` (`department_id`, not `dept`; PUT, not PATCH; no delete) |
| `api/leave-type/` | nothing |
| `api/holidays/` | nothing |

### Reuse and refactor

| Reuse | Refactor | Remove |
|---|---|---|
| `api/api.ts` interceptor | `UserContext` → query-backed | Unused `components/{app-sidebar,nav-*,team-switcher}.tsx` |
| `lib/queryClient.ts` | `router.tsx` | `DashboardSidebar`, `DashboardHeader` |
| `components/ui/*` | `dev-sidebar`/`dev-main`/`dev-user` → app shell | Role-named layouts and placeholder pages |
| `ProtectedRoute` (extend) | Department and unit services | Empty hook files, duplicate department hooks |
| Admin page UIs | `Login.tsx` redirect | `types/Profile.ts` (legacy boolean role flags) |
| `AuthLayout` (rebrand: says "Freeda") | | |

---

## B. Proposed Target Architecture

### Principles

- **Permissions decide what a user can do. Scope decides on which records. Workspaces only decide how it is arranged.**
- A workspace is a landing page plus a set of navigation links. It grants nothing.
- The Staff workspace is unconditional for any authenticated user. It does not check for the `staff` role name; the backend guarantees that role.
- One shell, one sidebar, one module per business capability.
- The current workspace comes from the URL. It is not stored.

### Diagram

```text
User ──< Role assignment (role + scope) >── Role ──< Permission
                          │
                          ▼
            GET /api/v1/users/me   (TanStack Query: ['auth','me'])
                          │
                          ▼
        access layer:  can(rule)  ·  scopesFor(permission)
          │                 │                    │
          ▼                 ▼                    ▼
   Workspace registry   Navigation config    Route handles
          │                 │                    │
          ▼                 ▼                    ▼
   Dashboards          Shared sidebar        RequireAccess / <Can>
          │
          ▼  compose widgets exported by
   ┌────────┬──────────┬───────┬────────────────┬─────────┐
   │ leave  │ payslips │ staff │ administration │ reports │
   └────────┴──────────┴───────┴────────────────┴─────────┘
          │  hooks → api
          ▼
   FastAPI: final authority (permission + ownership + scope)
```

### One access rule for everything

Workspaces, navigation items, routes and buttons all use the same shape:

```ts
type AccessRule = {
  anyPermission?: Permission[];
  anyRole?: string[]; // only to mirror backend routes that also demand a role
};
```

`can(rule)` mirrors the backend: superuser passes; `payslip:manage` satisfies any `payslip:*`; if both lists are present, both must match; an empty rule means "any authenticated user".

`anyRole` is a compatibility measure. Without it, the UI would show links that return 403. Remove it as the backend moves to permission-only checks.

### Workspaces

**Recommendation: derive workspaces in the frontend from effective permissions.** This needs no new backend field.

| Workspace | Path | Shown when |
|---|---|---|
| Staff | `/dashboard/staff` | always |
| Department | `/dashboard/department` | a `leave:view_department` / `leave:review` / `leave:recommend` permission **and** a department or unit scope |
| HR | `/dashboard/hr` | `leave:manage` or `onboarding:manage` |
| Finance | `/dashboard/finance` | any of `payslip:upload`, `view_all`, `review`, `approve`, `publish` |
| Administration | `/dashboard/admin` | `user:manage` or `role:manage` |

This differs from your illustrative contract, where the server sends `available_workspaces` with labels and paths. The backend enforces resources, not workspaces, so a server list would be a second copy of the same rules, and paths are a frontend concern. If you want workspace membership administered on the server, it can send IDs only (`"workspaces": ["staff","finance"]`) and one resolver function changes.

Today HR onboarding is gated on `user:manage`, which would also open Administration to HR staff. Hence the proposed `onboarding:manage`.

### Sidebar

```text
[ FMC Makurdi ]
Staff Dashboard                     always
MY STAFF SERVICES                   always signed-in self-service
  My Leave · Apply for Leave · Leave Balance · My Payslips · My Profile
WORKSPACES                          hidden if none
  Department · HR · Finance · Administration
MANAGEMENT                          hidden if empty; collapsible groups
  Leave ▸    Departmental requests · Recommendations · Approvals · Records · Types · Holidays
  Payroll ▸  Batches · All payslips
  Staff ▸    Employees · Onboarding · Departments · Units
  Access ▸   Users · Roles · Permissions · Audit log
  Reports ▸
[ user menu ]
```

Workspace links stay separate from module links. The workspace list is the switcher; a second switcher control is unnecessary. The header shows the active workspace and breadcrumbs. Links to unbuilt pages are omitted rather than pointed at `#`.

---

## C. Backend Integration Requirements

`/users/me` can stay at its current path. All changes below are additive unless noted.

### C1. Fix before relying on RBAC (security and correctness)

| # | Change | Why |
|---|---|---|
| 1 | Make activation tokens single-use | `activate_account` never checks whether the account was already activated. For 7 days, anyone holding the link can set a new password and is signed in. |
| 2 | Revoke sessions on password change, deactivation and logout (e.g. a token version column) | Old refresh tokens stay valid for 7 days. |
| 3 | Rate-limit login | The docstring says it is limited; the limiter is commented out. |
| 4 | Separate view from write on departments and units | One guard accepts `department:view` for create and update. |
| 5 | Add `DELETE /users/{id}/roles/{role_id}` | Roles can be assigned but not revoked. |
| 6 | Seed and protect `staff`; backfill users without it | Registration silently skips the role if missing, and the role can be deleted. |
| 7 | Fix the activation link | It points at `{frontend}/api/v1/auth/activate`. Should be `{frontend}/auth/activate`. |
| 8 | Fix `GET /users/users` | Router passes `skip`/`limit`; `UserService.list_users` takes neither, so the call fails. |
| 9 | Decide separation of duties | Only the *uploader* is blocked from approving. `payslip:manage` (granted to `system_admin` by migration) and superusers bypass it, so one admin can upload, approve and publish. The submitter is not checked. |

### C2. Needed for the architecture

| # | Change | Detail |
|---|---|---|
| 1 | Extend `/users/me` | `department`, `unit` (id and name), `ippis_number`, `designation`, `role_assignments[]` with scope. |
| 2 | Scoped role assignments | Add nullable `department_id`, `unit_id` to `user_roles`; widen the unique constraint (handle NULLs); accept scope on assignment. |
| 3 | Scope enforcement | A helper that returns the caller's allowed department/unit IDs for a permission, applied in queries. |
| 4 | New permissions | `onboarding:manage`, `role:manage`, `audit:view`, and the `leave:*` set. Keep the singular `resource:action` convention (`user:`, not `users:`). |
| 5 | Move to permission-only guards | Retire `require_role_and_permission` route by route. |
| 6 | Leave module | Types, holidays, balances, applications, review → recommend → approve workflow, history. Largest single item. |
| 7 | Later | Notifications, audit log read, per-module summary endpoints, profile update, user activate/deactivate, pagination with totals on users, onboarding, departments, units. |

Staff payslip self-service (`/payslips/me*`) needs no permission today. Keep it that way and do not gate "My Payslips" on `payslip:view_own`.

### C3. Session and permission changes

Server side already immediate. Client side: refetch `['auth','me']` on window focus, after any role or permission mutation, and when a request returns 403. Treat "Password change required." as a redirect to change-password. A wrong current password currently returns 401, which triggers a pointless refresh and replay; return 400 instead.

---

## D. Frontend Folder Structure

```text
src/
├── app/
│   ├── router/          router.tsx, guards (ProtectedRoute, RequireAccess)
│   ├── layouts/         AppShell.tsx, AuthLayout.tsx
│   ├── navigation/      navigation.config.ts, filter.ts, AppSidebar.tsx, Header.tsx
│   └── workspaces/      registry.ts (id, label, path, icon, access, widgets)
├── access/              permissions.ts, can.ts, useAccess.ts, Can.tsx
├── modules/
│   ├── auth/            api, hooks (useMe), pages (Login, Activate, ChangePassword)
│   ├── dashboard/       DashboardPage, WidgetGrid, WidgetCard
│   ├── payslips/        api, hooks, components, pages, types
│   ├── leave/           same shape
│   ├── staff/           employees, onboarding, departments, units
│   ├── administration/  users, roles, permissions, audit
│   ├── reports/
│   └── notifications/
├── components/          ui/ (shadcn) and shared DataTable, states, PageHeader
├── hooks/               generic only
└── lib/                 api client, queryClient, errors, utils, api-types
```

- `components/ui`, `lib` and `hooks` stay where `components.json` expects them; no separate `shared/` tree.
- Dependency direction: `app → modules → access → components/lib`. Modules do not import each other's internals; each exposes an `index.ts`.
- Create folders when a phase needs them. Add `schemas/` only with a validation library (none installed; Zod with React Hook Form is the usual choice for the leave and upload forms).

### Routing

```text
/auth/login · /auth/activate
/change-password                      signed in, no shell
ProtectedRoute                        loading, login redirect, forced password change
└── AppShell
    /                                 → /dashboard/staff
    /dashboard/staff
    /dashboard/:workspace             RequireAccess(workspace rule)
    /profile
    /payslips                         my payslips
    /payslips/:payslipId              my payslip (matches the staff email link)
    /payslips/batches[/:batchId]      RequireAccess (matches the approver email link)
    /leave/...  /staff/...  /admin/...
    *                                 NotFound
```

- `ProtectedRoute` answers "who are you". It stores the requested path and returns there after login, accepting relative in-app paths only.
- `RequireAccess` answers "may you see this" and renders a 403 page in place. It covers both workspace and permission routes, so separate `WorkspaceRoute` and `PermissionRoute` components are not needed.
- `<Can>` hides or disables buttons. For record-level rules (own batch), the module combines it with data, e.g. disable Approve when `uploaded_by_id === me.id`.
- Guards show a loader while `me` is loading, and an error with retry (not a login redirect) on network or 5xx failure.

### State

| State | Home |
|---|---|
| User, roles, permissions, scopes | Query `['auth','me']`; `useUser()` kept as a thin wrapper |
| Available workspaces | Derived from `me` |
| Current workspace | URL and route `handle` |
| Sidebar open/collapsed | Existing shadcn `SidebarProvider` |
| Module and widget data | Module query hooks |
| Filters, pagination | URL search params |

No Zustand or other store is needed.

---

## E. Implementation Phases

Complexity: L / M / H. Phase 0 is backend and can run alongside 1–4.

### Phase 0: Backend security and contract (M)
- **Objective:** C1, and C2 items 1 and 4.
- **Modify:** `services/auth.py`, `core/security.py`, `routers/{users,dept_router,unit_router}.py`, `services/user.py`, `schemas/user.py`, `tasks/email.py`, new migrations.
- **Depends on:** the separation-of-duties decision.
- **Outcome:** revocation works, `staff` is guaranteed, `/users/me` is sufficient.
- **Risk:** tightening guards can lock out existing accounts. Check current role data first.

### Phase 1: Stabilize the frontend (L)
- **Objective:** a green build and a test harness.
- **Create:** `vitest.config.ts`, test setup, MSW handlers.
- **Modify:** `dev-user.tsx`, `Login.tsx` (lint error), `DeveloperLayout.tsx` (remove second provider), `UserContext.tsx` (clear query cache on logout and expiry). Delete unused components.
- **Outcome:** `build`, `lint`, `test` pass.
- **Risk:** low.

### Phase 2: Auth context and account flows (M)
- **Objective:** query-backed `me`; activation and change-password pages; destination preserved.
- **Create:** `modules/auth/*`.
- **Modify:** `UserContext`, `ProtectedRoute`, `Login`, `types/user.types.ts`, `api/api.ts` (add `/auth/activate` and `/auth/logout` to auth paths).
- **Depends on:** 1; activation needs C1.1 and C1.7.
- **Outcome:** newly onboarded staff can get in.
- **Risk:** redirect loops between login, change-password and the shell.

### Phase 3: Access layer (L)
- **Create:** `access/*` with a typed permission catalogue and unit tests.
- **Depends on:** 2.
- **Outcome:** one `can()` used everywhere.
- **Risk:** drift from backend names. Keep the catalogue in one file.

### Phase 4: Shell, routes and Staff workspace (M)
- **Create:** `AppShell`, `RequireAccess`, 403 and 404 pages, Staff dashboard.
- **Modify:** `router.tsx`, `Login.tsx` (go to `/dashboard/staff`). Move admin pages under the new routes; retire role-named layouts.
- **Depends on:** 3.
- **Outcome:** everyone lands on the Staff dashboard; direct URLs are guarded.
- **Risk:** breaking bookmarks. Add temporary redirects.

### Phase 5: Workspaces and dynamic sidebar (M)
- **Create:** `workspaces/registry.ts`, `navigation/*`, breadcrumbs.
- **Modify:** `dev-sidebar`, `dev-main` (permission filter, `NavLink` active state, auto-open active group, flyouts in icon mode), `dev-team` → static brand.
- **Depends on:** 4.
- **Outcome:** navigation follows permissions; empty groups disappear.
- **Risk:** collapsed groups are unusable in icon mode without flyouts.

### Phase 6: Payslip module (H)
- **Create:** self-service list, detail and download; batch list, upload, progress, group resolution, review/approve/reject/publish; archive, replace and cancel last.
- **Depends on:** 5. Backend already exists.
- **Details:** per-upload timeout and progress bar; poll `/progress` with `refetchInterval` only while `UPLOADED` or `PROCESSING`; download as blob and revoke the object URL; handle 409 blocker messages and 429.
- **Outcome:** the first complete module end to end.
- **Risk:** salary data left in cache; use short `gcTime` and clear on logout.

### Phase 7: Staff and administration modules (M)
- **Objective:** fix departments and units against FastAPI; add onboarding, users, roles, permissions.
- **Modify:** department and unit services, types and pages; move into `modules/staff`.
- **Depends on:** 5; revocation UI needs C1.5, scoped assignment needs C2.2.
- **Outcome:** administration works against the real API.
- **Risk:** hide delete actions, since the backend has no delete for departments or units.

### Phase 8: Leave module (H, blocked)
- **Objective:** self-service, departmental review and recommendation, HR administration, approvals, in one module.
- **Depends on:** C2.2, C2.3, C2.6. Agree the OpenAPI contract first, then build.
- **Modify:** existing Leave Types and Holidays pages move into `modules/leave`. Hide their links until endpoints exist.
- **Outcome:** one module serving all leave actors.
- **Risk:** workflow rules are not yet specified (who recommends, who approves, what happens when the applicant is the HOD).

### Phase 9: Workspace dashboards and widgets (M)
- Build incrementally: Staff and Finance widgets after Phase 6, Admin after 7, Department and HR after 8.
- Each widget has its own query, loading, empty and error state. No single dashboard endpoint.
- **Risk:** counts computed from paginated lists will be wrong. Use `total` or add summary endpoints.

### Phase 10: Hardening (M)
- Lazy route modules, Playwright suite, accessibility and mobile pass, OpenAPI types in CI.

---

## F. API Contract and TypeScript Interfaces

### Proposed `/users/me` additions

Existing fields stay.

```json
{
  "id": 25,
  "sur_name": "Doe",
  "first_name": "John",
  "is_superuser": false,
  "must_change_password": false,
  "role_names": ["staff", "hod"],
  "permission_names": ["leave:review", "leave:recommend"],
  "department": { "id": 3, "name": "Nursing Services" },
  "unit": null,
  "role_assignments": [
    { "role": "staff", "department_id": null, "unit_id": null, "permissions": [] },
    { "role": "hod", "department_id": 3, "unit_id": null,
      "permissions": ["leave:review", "leave:recommend"] }
  ]
}
```

Per-assignment permissions matter: a flat list cannot say *where* a permission applies when someone holds two scoped roles.

### Interfaces

```ts
export type Permission = `${string}:${string}`; // narrow to a literal union from the catalogue

export interface RoleAssignment {
  role: string;
  department_id: number | null;
  unit_id: number | null;
  permissions: Permission[];
}

export interface AuthUser {
  id: number;
  username: string;
  sur_name: string;
  first_name: string;
  other_name: string | null;
  email: string | null; // currently typed as string; the API can return null
  is_active: boolean;
  is_superuser: boolean;
  must_change_password: boolean;
  role_names: string[];
  permission_names: Permission[];
  department?: { id: number; name: string } | null; // proposed
  unit?: { id: number; name: string } | null;       // proposed
  role_assignments?: RoleAssignment[];              // proposed
}

export interface AccessRule {
  anyPermission?: Permission[];
  anyRole?: string[];
}

export type WorkspaceId = "staff" | "department" | "hr" | "finance" | "admin";

export interface Workspace {
  id: WorkspaceId;
  label: string;
  path: `/dashboard/${string}`;
  icon: LucideIcon;
  access: AccessRule;
  requiresScope?: boolean;
}

export interface NavItem {
  id: string;
  label: string;
  to?: string;            // absent for groups
  icon?: LucideIcon;
  access?: AccessRule;    // a group is visible if any child is
  workspace?: WorkspaceId;
  children?: NavItem[];
}

export interface DashboardDefinition {
  workspace: WorkspaceId;
  title: string;
  widgets: DashboardWidget[];
}

export interface DashboardWidget {
  id: string;
  access?: AccessRule;
  size: "sm" | "md" | "lg";
  component: React.LazyExoticComponent<React.ComponentType>;
}
```

**Assumptions:** one HOD or Unit Head may hold several scoped assignments; scope is department or unit only; leave permission names are provisional.

**Generated types:** use `openapi-typescript` against FastAPI's `/openapi.json` for request and response types. Keep the existing Axios services; a generated client is not needed.

**Query keys:** one factory per module, e.g. `payslipKeys.mine(filters)`, `payslipKeys.batch(id)`. After role or permission mutations invalidate `['auth','me']` and the administration keys. If `me` changes permissions, remove cached data for modules no longer permitted.

---

## G. Security and Authorization Matrix

Intended defaults, to be confirmed. Real access follows the permissions in the database plus backend scope checks. Roles are additive.

| Capability | Staff | Unit Head | HOD | HR | Finance | Admin |
|---|---|---|---|---|---|---|
| Staff workspace, own profile, own leave, own payslips | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Department workspace | | ✔ unit | ✔ dept | | | |
| View and review team leave | | ✔ unit | ✔ dept | all | | |
| Recommend leave | | ✔ unit | ✔ dept | | | |
| Approve leave | | | open | open | | |
| Leave types, holidays, records | | | | ✔ | | |
| HR workspace, onboarding | | | | ✔ | | |
| Departments and units (write) | | | | ✔ | | ✔ |
| Finance workspace, view batches | | | | | ✔ | |
| Upload, process, review, submit | | | | | ✔ preparer | |
| Approve, reject, publish | | | | | ✔ approver, not own upload | |
| Users, roles, permissions | | | | | | ✔ |
| Audit log | | | | | | ✔ |

- Split Finance into preparer and approver roles.
- Reconsider giving `system_admin` `payslip:manage`; system administration need not imply payroll authority.
- Nobody should review or approve their own leave application, enforced server-side.

---

## H. Testing Strategy

No tests exist in either project.

**Tools:** Vitest, React Testing Library, MSW, Playwright; pytest with httpx for the backend.

**Persona fixtures:** staff; +HOD; +Unit Head; +HR; +Finance preparer; +Finance approver; +Admin; +HOD+HR; +Finance+Admin; superuser; HOD of A and HOD of B.

**Unit**
- `can()`: union, superuser, `payslip:manage` superset, role-and-permission rules, empty rule.
- Workspace resolution per persona; department hidden without scope.
- Navigation filtering removes empty groups.
- Return-path validation rejects external URLs.

**Integration (RTL and MSW)**
- Login lands on `/dashboard/staff`; protected deep link returns after login.
- Direct URL to a forbidden route renders 403 and issues no data request.
- No redirect or flicker while `me` is pending.
- 401 → refresh → replay; failed refresh → login with cache cleared.
- Revoked role: 403 triggers `me` refetch, links disappear.
- Approve disabled for own upload.
- User A logs out, user B logs in, none of A's data renders.

**Backend (the real security tests)**
- Every route × persona returns the expected status.
- Staff cannot fetch another user's payslip by ID.
- HOD of A cannot list or act on B's leave.
- Separation of duties on approve and publish.
- Revoked role or deactivated user is refused on the next request.
- Activation token cannot be reused.
- Sensitive actions write audit records.

**End to end (Playwright, seeded database)**
- Each persona sees the right sidebar and workspaces.
- Payroll: upload → process → resolve → submit → second user approves → publish → staff downloads.
- Leave: apply → recommend → approve (after Phase 8).
- Mobile viewport navigation.

---

## I. Risks and Recommendations

| Risk | Level | Recommendation |
|---|---|---|
| Backend gaps in C1 (activation reuse, no revocation, no login limit) | High | Fix before production use. |
| No leave backend | High | Specify the workflow and contract early. It sets the schedule. |
| No scope model | High | Add before any departmental data is exposed. |
| Cached data crossing users | High | Clear the query cache on logout and expiry (Phase 1). |
| One person controlling payroll end to end | High | Policy decision, then enforce server-side. |
| Role-name checks in the backend | Medium | Migrate to permissions; until then mirror with `anyRole`. |
| Treating hidden UI as security | Medium | Backend tests per route. |
| Frontend and backend permission drift | Medium | Single catalogue; a test comparing it with a seeded permission list. |
| Role data in the database may not match this plan | Medium | Export roles and permissions before Phase 0. |
| Duplicated shells and hooks | Medium | Delete in Phases 1 and 4 rather than carrying both. |
| Production cookies | Medium | HTTPS, `COOKIE_SECURE=true`, preferably same site for app and API. |
| Over-engineering | Low | No micro-frontends, extra state store or plugin system. |

**Performance:** lazy-load route modules; server-side pagination and filtering with `placeholderData: keepPreviousData`; one shared `DataTable`; independent widget queries with a longer `staleTime` for reference data; poll only active batches; one error-to-message mapper for FastAPI's `detail` (string or array).

**Note on this document:** it describes unfixed security weaknesses. Consider that before committing it to a shared or public repository.

---

## J. Prioritized Task Checklist

**P0: security and unblockers**
- [ ] (M) Single-use activation tokens
- [ ] (M) Session revocation; (L) login rate limit
- [ ] (L) Fix department/unit write guard
- [ ] (L) Fix activation link and `GET /users/users`
- [ ] (L) Seed, protect and backfill `staff`; add role removal
- [ ] (L) Fix the 2 type errors and 1 lint error
- [ ] (L) Clear query cache on logout; remove duplicate `UserProvider`

**P1: foundation**
- [ ] (L) Test harness
- [ ] (M) Query-backed `me`, activation and change-password pages
- [ ] (L) Access layer with tests
- [ ] (M) App shell, guards, 403/404, Staff dashboard as default
- [ ] (M) Workspace registry and permission-driven sidebar
- [ ] (M) Extend `/users/me`; add new permissions

**P2: modules**
- [ ] (H) Payslip self-service, then finance workflow
- [ ] (M) Departments, units, onboarding, users and roles against FastAPI
- [ ] (M) Scoped role assignments and enforcement
- [ ] (H) Leave backend, then leave module

**P3: completion**
- [ ] (M) Workspace dashboards and widgets
- [ ] (M) Notifications, audit views, reports
- [ ] (M) Playwright suite, lazy loading, OpenAPI types in CI

---

## Open Decisions

The plan proceeds on the stated default unless you say otherwise.

| Question | Default assumed |
|---|---|
| Is `alis-api` the backend, and will leave be built there? | Yes |
| Can one person head several departments or units, or act temporarily? | Several yes; acting dates not modelled |
| What is the leave chain, and who gives final approval? | Unit Head → HOD → HR; to be specified |
| May a payroll administrator approve their own upload? | No |
| Which roles already exist in the database? | Only those referenced in code |
