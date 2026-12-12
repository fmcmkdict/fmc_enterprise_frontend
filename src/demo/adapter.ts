/*
 * An in-memory stand-in for the API, plugged into axios. It exists so the UI can
 * be viewed and tested without a backend. It is not a security boundary.
 */
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import api from "@/api/api";
import { createDemoData, type DemoData } from "./data";

type Result = [status: number, body?: unknown];
type User = DemoData["users"]["staff"];
interface Ctx { data: DemoData; user: User; params: Record<string, unknown>; body: Record<string, unknown>; match: string[] }

const SESSION = "demo-user";
const paged = <T>(items: T[], p: Record<string, unknown>) => {
  const page = Number(p.page ?? 1), page_size = Number(p.page_size ?? 20);
  return { items: items.slice((page - 1) * page_size, page * page_size), total: items.length, page, page_size };
};

const STAGES: Record<string, string> = { review: "PENDING_REVIEW", recommendation: "PENDING_RECOMMENDATION", approval: "PENDING_APPROVAL" };
const NEXT: Record<string, string> = { review: "PENDING_RECOMMENDATION", recommend: "PENDING_APPROVAL", approve: "APPROVED", reject: "REJECTED", cancel: "CANCELLED" };
const BATCH_NEXT: Record<string, string> = { submit: "PENDING_APPROVAL", approve: "APPROVED", reject: "REJECTED", publish: "PUBLISHED", cancel: "CANCELLED", archive: "ARCHIVED", process: "PROCESSING" };

function actions(user: User, status: string, applicantId: number) {
  if (applicantId === user.id) return status.startsWith("PENDING") ? ["cancel"] : [];
  const needed = { PENDING_REVIEW: "review", PENDING_RECOMMENDATION: "recommend", PENDING_APPROVAL: "approve" }[status];
  return needed && user.permission_names.includes(`leave:${needed}`) ? [needed, "reject"] : [];
}

const withActions = (ctx: Ctx, rows: DemoData["requests"]) =>
  paged(rows.map((r) => ({ ...r, allowed_actions: actions(ctx.user, r.status, r.applicant.id) })), ctx.params);

const routes: [method: string, pattern: RegExp, handler: (ctx: Ctx) => Result][] = [
  ["get", /^users\/me$/, (c) => [200, c.user]],
  ["get", /^users\/users$/, (c) => [200, Object.values(c.data.users)]],

  ["get", /^payslips\/me$/, (c) => [200, paged(c.data.payslips.filter((p) => p.status === "PUBLISHED"), c.params)]],
  ["get", /^payslips\/me\/([\w-]+)$/, (c) => { const p = c.data.payslips.find((x) => x.id === c.match[1]); return p ? [200, p] : [404, { detail: "Payslip not found." }]; }],
  ["get", /download$/, () => [200, new Blob(["%PDF-1.4 demo"], { type: "application/pdf" })]],
  ["get", /^payslips$/, (c) => [200, paged(c.data.payslips, c.params)]],
  ["get", /^payslips\/batches$/, (c) => [200, paged(c.data.batches.filter((b) => !c.params.status || b.status === c.params.status), c.params)]],
  ["get", /^payslips\/batches\/([\w-]+)(?:\/progress)?$/, (c) => {
    const batch = c.data.batches.find((b) => b.id === c.match[1]);
    if (!batch) return [404, { detail: "Batch not found." }];
    const payslips = c.data.payslips.filter((p) => p.batch_id === batch.id);
    return [200, {
      ...batch, batch_id: batch.id, stored: batch.staff_matched, published: 0,
      groups: batch.id === "b-1" ? c.data.groups : [], errors: [],
      approvals: batch.status === "PENDING_APPROVAL" ? [{ id: "a-1", action: "SUBMITTED", actor_label: "Musa Bello (4)", reason: null, created_at: batch.submitted_at }] : [],
      payslips, payslip_total: payslips.length,
    }];
  }],
  ["post", /^payslips\/batches\/([\w-]+)\/(submit|approve|reject|publish|cancel|archive|process)$/, (c) => {
    const batch = c.data.batches.find((b) => b.id === c.match[1]);
    if (batch) batch.status = BATCH_NEXT[c.match[2]];
    return [200, batch];
  }],
  ["post", /^payslips\/batches\/[\w-]+\/groups\/([\w-]+)\/(assign|discard)$/, (c) => {
    const group = c.data.groups.find((g) => g.id === c.match[1]);
    if (group) group.resolution = c.match[2] === "assign" ? "ASSIGNED" : "DISCARDED";
    return [200, {}];
  }],

  ["get", /^leave\/balances\/me$/, (c) => [200, c.data.balances]],
  ["get", /^leave\/requests\/me$/, (c) => [200, withActions(c, c.data.requests.filter((r) => r.applicant.id === c.user.id))]],
  ["get", /^leave\/requests$/, (c) => {
    const status = c.params.stage ? STAGES[String(c.params.stage)] : c.params.status;
    return [200, withActions(c, c.data.requests.filter((r) => (!status || r.status === status) && r.applicant.id !== c.user.id))];
  }],
  ["post", /^leave\/requests$/, (c) => {
    const type = c.data.leaveTypes.find((t) => t.id === c.body.leave_type_id)!;
    const days = (Date.parse(String(c.body.end_date)) - Date.parse(String(c.body.start_date))) / 86_400_000 + 1;
    const request = {
      ...c.data.requests[0], id: c.data.requests.length + 1, leave_type_id: type.id, leave_type_name: type.name,
      applicant: { ...c.data.requests[0].applicant, id: c.user.id, full_name: `${c.user.sur_name} ${c.user.first_name}` },
      start_date: String(c.body.start_date), end_date: String(c.body.end_date), working_days: days, status: "PENDING_REVIEW",
    };
    c.data.requests.unshift(request);
    return [201, request];
  }],
  ["post", /^leave\/requests\/(\d+)\/(review|recommend|approve|reject|cancel)$/, (c) => {
    const request = c.data.requests.find((r) => r.id === Number(c.match[1]));
    if (request) request.status = NEXT[c.match[2]];
    return [200, request];
  }],
  ["get", /^leave\/types$/, (c) => [200, c.data.leaveTypes]],
  ["get", /^leave\/holidays$/, (c) => [200, c.data.holidays]],

  ["get", /^department$/, (c) => [200, c.data.departments]],
  ["post", /^department$/, (c) => {
    const row = { ...c.data.departments[0], id: c.data.departments.length + 1, name: String(c.body.name), description: (c.body.description as string) ?? null };
    c.data.departments.push(row);
    return [201, row];
  }],
  ["get", /^units$/, (c) => [200, c.data.units]],
  ["get", /^onboarding\/batches$/, (c) => [200, c.data.onboarding]],
  ["get", /^onboarding\/batches\/\d+$/, (c) => [200, { ...c.data.onboarding[0], errors: [{ id: 1, row_number: 7, row_identifier: "jdoe", field_name: "ippis_number", error_message: "Already exists." }] }]],
  ["get", /^rbac\/roles$/, (c) => [200, [...new Map(Object.values(c.data.users).flatMap((u) => u.roles).map((r) => [r.name, r])).values()]]],
  ["get", /^rbac\/permissions$/, (c) => [200, [...new Set(Object.values(c.data.users).flatMap((u) => u.permission_names))].sort().map((name, i) => ({ id: i + 1, name, description: null }))]],
  ["get", /^audit-logs$/, (c) => [200, paged([{ id: "1", actor_label: "Funmi Adeyemi (5)", action: "PUBLISH", target: "Payroll batch", ip: "10.0.0.4", created_at: c.data.batches[2].published_at }], c.params)]],
];

function respond(config: InternalAxiosRequestConfig, [status, body]: Result) {
  const response = { data: body, status, statusText: String(status), headers: {}, config };
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(new AxiosError(`HTTP ${status}`, undefined, config, null, response));
}

export function createDemoAdapter(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): AxiosAdapter {
  const data = createDemoData();
  return async (config) => {
    const method = config.method ?? "get";
    const path = (config.url ?? "").replace(/^\/?api\/v1\//, "");
    const body = typeof config.data === "string" ? JSON.parse(config.data) : {};

    if (path === "auth/login") {
      if (!(body.username in data.users)) return respond(config, [401, { detail: "Incorrect username or password." }]);
      storage.setItem(SESSION, body.username);
      return respond(config, [200, { message: "Logged in" }]);
    }
    if (path === "auth/logout") {
      storage.removeItem(SESSION);
      return respond(config, [200, { message: "Logged out" }]);
    }
    const user = data.users[storage.getItem(SESSION) as keyof DemoData["users"]];
    if (!user) return respond(config, [401, { detail: "Could not validate credentials." }]);

    for (const [verb, pattern, handler] of routes) {
      const match = verb === method && pattern.exec(path);
      if (match) return respond(config, handler({ data, user, params: config.params ?? {}, body, match }));
    }
    // Other writes are accepted but not remembered.
    return respond(config, method === "get" ? [404, { detail: "Not Found" }] : [200, {}]);
  };
}

export function installDemoApi() {
  api.defaults.adapter = createDemoAdapter(sessionStorage);
}
