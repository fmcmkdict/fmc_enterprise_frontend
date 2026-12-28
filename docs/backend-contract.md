# What the API needs to provide

For whoever works on `alis-api`. The web app is built against these. **Part 1 already works**, **Part 2 is missing**, **Part 3 should be fixed**.

A screen whose endpoint returns 404 or 405 shows "Not available on the server yet", so endpoints can be added one at a time.

## Connection settings

| Setting | Value |
|---|---|
| Web app `.env` | `VITE_API_URL=http://localhost:8000` |
| API `.env` | `FRONTEND_URL=http://localhost:5173`, `API_PREFIX=/api/v1` |
| Auth | HttpOnly cookies; the app sends `withCredentials` |
| Errors | `{"detail": "..."}` or FastAPI's validation list. `detail` is shown to the user. |

## Part 1: existing endpoints the app now calls

- Auth: `login`, `logout`, `refresh`, `activate`, `change-password`, `register`
- Users: `GET /users/me`, `GET /users`, `POST /users/{id}/roles`, `PATCH /users/{id}/superuser`
- The employee directory sends `search`, `skip` and `limit` to `GET /users`. The response contains `items` for the requested page and `total` for all matching users. A blank search lists all users.
- Organisation: `GET|POST /department`, `PUT /department/{id}`, `GET|POST /units`, `PUT /units/{id}`
- Onboarding: template, bulk upload, batches, batch detail
- RBAC: roles and permissions list, create, delete; `PUT /rbac/roles/{name}/permissions`
- Payslips: every route under `/payslips`

## Part 2: missing endpoints

All paths are under `/api/v1`. Paginated responses are `{ "items": [], "total": 0, "page": 1, "page_size": 20 }`.

### Leave

| Method and path | Body or query | Returns | Who |
|---|---|---|---|
| `GET /leave/types` | | `LeaveType[]` | any signed-in user |
| `POST /leave/types`, `PATCH|DELETE /leave/types/{id}` | `name`, `number_of_days`, `multiple_times`, `description` | `LeaveType` | `leave:manage` |
| `GET /leave/holidays` | | `Holiday[]` | any signed-in user |
| `POST /leave/holidays`, `PATCH|DELETE /leave/holidays/{id}` | `name`, `start_date`, `end_date`, `is_recurring`, `holiday_type`, `description` | `Holiday` | `leave:manage` |
| `GET /leave/balances/me` | | `LeaveBalance[]` | self |
| `GET /leave/requests/me` | `page`, `page_size` | page of `LeaveRequest` | self |
| `POST /leave/requests` | `leave_type_id`, `start_date`, `end_date`, `reason` | `LeaveRequest` | self |
| `GET /leave/requests` | `stage` = `review`, `recommendation` or `approval`; or `status`; `page`, `page_size` | page of `LeaveRequest`, **limited to the caller's scope** | see below |
| `POST /leave/requests/{id}/review` | `comment` | `LeaveRequest` | `leave:review` |
| `POST /leave/requests/{id}/recommend` | `comment` | `LeaveRequest` | `leave:recommend` |
| `POST /leave/requests/{id}/approve` | `comment` | `LeaveRequest` | `leave:approve` |
| `POST /leave/requests/{id}/reject` | `comment` (required) | `LeaveRequest` | whoever holds the current stage |
| `POST /leave/requests/{id}/cancel` | `comment` | `LeaveRequest` | the applicant |

```json
{
  "id": 1,
  "applicant": { "id": 7, "full_name": "…", "department_name": "…", "unit_name": null },
  "leave_type_id": 1,
  "leave_type_name": "Annual Leave",
  "start_date": "2027-01-11",
  "end_date": "2027-01-22",
  "working_days": 10,
  "reason": "…",
  "status": "PENDING_REVIEW",
  "allowed_actions": ["review", "reject"],
  "created_at": "2026-12-08T09:00:00Z"
}
```

- `status`: `PENDING_REVIEW`, `PENDING_RECOMMENDATION`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `CANCELLED`.
- `allowed_actions` drives the buttons. The server works it out from permission, scope, stage and ownership. Nobody may act on their own request except to cancel it.
- `LeaveBalance`: `leave_type_id`, `leave_type_name`, `entitled_days`, `used_days`, `pending_days`, `remaining_days`.
- The review, recommendation, approval chain is provisional. Confirm it before building.

New permissions: `leave:view_department`, `leave:review`, `leave:recommend`, `leave:approve`, `leave:manage`.

### Access and users

| Endpoint | Purpose |
|---|---|
| `DELETE /users/{id}/roles/{role_id}` | Revoke a role. Refuse to remove `staff`. |
| `GET /audit-logs?page=` | page of `{ id, actor_label, action, target, ip, created_at }`, guarded by `audit:view` |

### Extra fields on `GET /users/me`

```json
{
  "department": { "id": 3, "name": "Nursing Services" },
  "unit": null,
  "ippis_number": "123456",
  "designation": "Nursing Officer",
  "role_assignments": [
    { "role": "hod", "department_id": 3, "unit_id": null, "permissions": ["leave:review"] }
  ]
}
```

Without these the app still works, but the profile shows blanks and the Department workspace is decided by permission alone.

## Part 3: fixes

| # | Fix |
|---|---|
| 1 | Make activation tokens single-use. A used link can currently reset the password for 7 days. |
| 2 | Revoke refresh tokens on logout, password change and deactivation. |
| 3 | Rate-limit login. |
| 4 | `department:view` must not allow create or update (departments and units). |
| 5 | Resolved. The employee directory uses `GET /users` with search and pagination. |
| 6 | Activation email should link to `/auth/activate`, not `/api/v1/auth/activate`. The app accepts both for now. |
| 7 | Seed and protect the `staff` role; give it to users who lack it. |
| 8 | Stop an uploader approving or publishing their own payroll batch. The app hides this; the API still allows it with `payslip:manage` or superuser. |
| 9 | Return 400, not 401, for a wrong current password. |

## Roles the app expects

Guards that mirror today's role checks are in `src/access/rules.ts`: `system_admin`, `super_admin`, `hr_admin`, `hr_officer`. Everything else is decided by permission. When an API route stops requiring a role, remove `anyRole` from the matching rule.
