import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";

const SESSION_KEY = "test-user";

const workspace = (slug: string, name: string, display_order: number, icon_key: string) => ({
  slug,
  name,
  description: null,
  display_order,
  icon_key,
});

const person = (
  username: string,
  id: number,
  sur_name: string,
  first_name: string,
  roles: [string, string[]][],
  workspaces: ReturnType<typeof workspace>[],
) => ({
  id,
  username,
  sur_name,
  first_name,
  other_name: null,
  email: `${username}@example.org`,
  is_active: true,
  is_superuser: false,
  must_change_password: false,
  created_at: "2025-01-01T00:00:00.000Z",
  created_by_id: null,
  roles: roles.map(([name, permissions], i) => ({
    id: i === 0 ? 1 : id * 10 + i,
    name,
    description: null,
    permissions: permissions.map((p, j) => ({ id: j + 1, name: p, description: null })),
  })),
  role_names: roles.map(([name]) => name),
  permission_names: roles.flatMap(([, p]) => p),
  workspaces,
  department_id: 1,
  department_name: "Nursing Services",
  unit_id: 1,
  unit_name: "Accident and Emergency",
  ippis_number: `1000${id}`,
  designation: "Officer",
});

export function createTestFixtures() {
  const users = {
    staff: person("staff", 1, "Adaeze", "Okafor", [["staff", []]], [
      workspace("staff", "Staff", 1, "person"),
    ]),
    hod: person(
      "hod",
      2,
      "Terhemba",
      "Iorfa",
      [
        ["staff", []],
        ["hod", ["leave:view_department", "leave:review", "leave:recommend"]],
      ],
      [workspace("staff", "Staff", 1, "person"), workspace("department", "Department", 2, "people")],
    ),
    hr: person(
      "hr",
      3,
      "Ngozi",
      "Eze",
      [
        ["staff", []],
        ["hr_admin", ["leave:manage", "leave:approve", "user:manage", "department:view", "department:create", "department:update"]],
      ],
      [workspace("staff", "Staff", 1, "person"), workspace("hr", "Human Resources", 2, "people")],
    ),
    preparer: person(
      "preparer",
      4,
      "Musa",
      "Bello",
      [
        ["staff", []],
        ["finance_officer", ["payslip:upload", "payslip:view_all", "payslip:process", "payslip:review", "payslip:download"]],
      ],
      [workspace("staff", "Staff", 1, "person"), workspace("finance", "Finance", 2, "settings")],
    ),
    approver: person(
      "approver",
      5,
      "Funmi",
      "Adeyemi",
      [
        ["staff", []],
        ["finance_approver", ["payslip:view_all", "payslip:approve", "payslip:reject", "payslip:publish", "payslip:download", "payslip:email"]],
      ],
      [workspace("staff", "Staff", 1, "person"), workspace("finance", "Finance", 2, "settings")],
    ),
    admin: person(
      "admin",
      6,
      "Aondona",
      "Tyokaa",
      [
        ["staff", []],
        ["system_admin", ["user:manage", "role:manage", "audit:view", "department:manage"]],
      ],
      [
        workspace("staff", "Staff", 1, "person"),
        workspace("hr", "Human Resources", 2, "people"),
        workspace("setup", "Setup", 4, "settings"),
      ],
    ),
  };

  const payslips = [
    {
      id: "p-1",
      batch_id: "b-3",
      user_id: 1,
      ippis_number: "10001",
      page_start: 1,
      page_end: 1,
      file_size: 48_000,
      status: "PUBLISHED",
      version: 1,
      payroll_year: 2026,
      payroll_month: 10,
      published_at: "2026-10-25T00:00:00.000Z",
      available: true,
      email_status: "SENT",
      created_at: "2026-10-25T00:00:00.000Z",
    },
  ];

  const batches = [
    {
      id: "b-2",
      payroll_year: 2026,
      payroll_month: 11,
      description: null,
      original_filename: "payroll-2026-11.pdf",
      file_size: 18_400_000,
      page_count: 1240,
      status: "PENDING_APPROVAL",
      staff_matched: 1236,
      unmatched: 0,
      duplicates: 0,
      upload_failed: 0,
      pages_unassigned: 0,
      missing_staff_count: 12,
      expected_staff_count: 1248,
      uploaded_by_id: 4,
      replaces_batch_id: null,
      submitted_at: "2026-11-22T00:00:00.000Z",
      published_at: null,
      created_at: "2026-11-21T00:00:00.000Z",
    },
  ];

  return { users, payslips, batches };
}

type TestFixtures = ReturnType<typeof createTestFixtures>;
type Result = [status: number, body?: unknown];

const paged = <T>(items: T[], params: Record<string, unknown>) => {
  const page = Number(params.page ?? 1);
  const page_size = Number(params.page_size ?? 20);
  return { items: items.slice((page - 1) * page_size, page * page_size), total: items.length, page, page_size };
};

function respond(config: InternalAxiosRequestConfig, [status, body]: Result) {
  const response = { data: body, status, statusText: String(status), headers: {}, config };
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(new AxiosError(`HTTP ${status}`, undefined, config, null, response));
}

export function createMockApiAdapter(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): AxiosAdapter {
  const data = createTestFixtures();

  return async (config) => {
    const method = config.method ?? "get";
    const path = (config.url ?? "").replace(/^\/?api\/v1\//, "");
    const body = typeof config.data === "string" ? JSON.parse(config.data) : {};
    const params = (config.params ?? {}) as Record<string, unknown>;

    if (path === "auth/login" && method === "post") {
      if (!(body.username in data.users)) {
        return respond(config, [401, { detail: "Incorrect username or password." }]);
      }
      storage.setItem(SESSION_KEY, body.username);
      return respond(config, [200, { message: "Logged in" }]);
    }
    if (path === "auth/logout" && method === "post") {
      storage.removeItem(SESSION_KEY);
      return respond(config, [200, { message: "Logged out" }]);
    }

    const user = data.users[storage.getItem(SESSION_KEY) as keyof TestFixtures["users"]];
    if (!user) return respond(config, [401, { detail: "Could not validate credentials." }]);

    if (method === "get" && path === "users/me") return respond(config, [200, user]);
    if (method === "get" && path === "users") {
      const search = String(params.search ?? "").toLowerCase();
      const skip = Number(params.skip ?? 0);
      const limit = Number(params.limit ?? 10);
      const matches = Object.values(data.users).filter((u) => u.username.includes(search));
      // Keep subsequent role mutations separate from the cached directory response.
      const items = structuredClone(matches.slice(skip, skip + limit));
      return respond(config, [200, { total: matches.length, items }]);
    }
    if (method === "get" && path === "onboarding/activations" && params.status === "PENDING") {
      return respond(config, [200, { total: 0, items: [] }]);
    }
    if (method === "get" && /^onboarding\/users\/\d+\/activation-status$/.test(path)) {
      const userId = Number(path.split("/")[2]);
      return respond(config, [200, {
        user_id: userId, username: "jdoe", email: "john.doe@example.gov.ng", batch_id: 10,
        is_active: true, activation_method: "EMAIL_TOKEN", must_change_password: false,
        temporary_password_expires_at: null, temporary_password_claimed_at: null,
        activation_status: "PENDING", activation_issued_at: "2026-12-26T05:16:03.312557Z",
        activation_sent_at: null, activation_expires_at: "2027-01-02T05:16:03.312557Z",
        activated_at: null, has_valid_token: true,
      }]);
    }
    if (method === "get" && path === "onboarding/activation-summary") {
      return respond(config, [200, {
        total_accounts: 8, email_activation_required: 5, password_change_required: 1,
        password_expired: 0, setup_complete: 2, activated: 3, pending: 1, expired: 1,
        not_required: 0, unknown: 0, valid_outstanding_tokens: 1, activation_rate: 60,
      }]);
    }
    if (method === "post" && path === "auth/register") {
      if (body.username in data.users) {
        return respond(config, [409, { detail: "Username already exists." }]);
      }
      return respond(config, [201, {
        ...body,
        activation_email_sent: Boolean(body.email),
        temporary_password: body.email ? null : "mock-only-password",
      }]);
    }
    if (method === "delete" && /^rbac\/users\/\d+\/roles\/\d+$/.test(path)) {
      const [, , userId, , roleId] = path.split("/").map(Number);
      const target = Object.values(data.users).find((u) => u.id === userId);
      const role = target?.roles.find((r) => r.id === roleId);
      if (!target || !role) return respond(config, [404, { detail: "User does not have that role." }]);
      target.roles = target.roles.filter((r) => r.id !== roleId);
      target.role_names = target.roles.map((r) => r.name);
      target.permission_names = target.roles.flatMap((r) => r.permissions.map((p) => p.name));
      return respond(config, [200, target]);
    }
    if (method === "get" && path === "users/search") {
      const ippis = String(params.ippis_number ?? "");
      const found = Object.values(data.users).find((u) => u.ippis_number === ippis);
      return respond(config, found ? [200, found] : [404, { detail: "User not found." }]);
    }
    if (method === "get" && path === "payslips/me") return respond(config, [200, paged(data.payslips, params)]);
    if (method === "get" && /^payslips\/me\/[\w-]+$/.test(path)) {
      const id = path.split("/").pop();
      const payslip = data.payslips.find((p) => p.id === id);
      return respond(config, payslip ? [200, payslip] : [404, { detail: "Payslip not found." }]);
    }
    if (method === "get" && path === "payslips/batches") {
      return respond(config, [200, paged(data.batches, params)]);
    }
    if (method === "get" && /^payslips\/batches\/[\w-]+(?:\/progress)?$/.test(path)) {
      const id = path.split("/")[2];
      const batch = data.batches.find((b) => b.id === id);
      if (!batch) return respond(config, [404, { detail: "Batch not found." }]);
      return respond(config, [
        200,
        {
          ...batch,
          batch_id: batch.id,
          stored: batch.staff_matched,
          published: 0,
          groups: [],
          errors: [],
          approvals:
            batch.status === "PENDING_APPROVAL"
              ? [{ id: "a-1", action: "SUBMITTED", actor_label: "Musa Bello (4)", reason: null, created_at: batch.submitted_at }]
              : [],
          payslips: [],
          payslip_total: 0,
        },
      ]);
    }
    if (method === "post" && /^payslips\/batches\/[\w-]+\/approve$/.test(path)) {
      const id = path.split("/")[2];
      const batch = data.batches.find((b) => b.id === id);
      if (batch) batch.status = "APPROVED";
      return respond(config, [200, batch]);
    }
    if (method === "get" && (path === "leave/requests/me" || path === "leave/requests")) {
      return respond(config, [200, paged([], params)]);
    }
    if (method === "get" && ["leave/balances/me", "leave/types", "leave/holidays", "department", "units", "onboarding/batches", "rbac/roles", "rbac/permissions"].includes(path)) {
      return respond(config, [200, []]);
    }

    return respond(config, method === "get" ? [404, { detail: "Not Found" }] : [200, {}]);
  };
}
