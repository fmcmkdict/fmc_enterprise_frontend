/* Sample records for demo mode. Names and numbers are invented. */
const now = new Date();
const iso = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86_400_000).toISOString();
const day = (offset: number) => iso(-offset).slice(0, 10);
const workspace = (slug: string, name: string, display_order: number, icon_key: string) => ({
  slug, name, description: null, display_order, icon_key,
});

const person = (
  username: string,
  id: number,
  sur_name: string,
  first_name: string,
  roles: [string, string[]][],
  workspaces: ReturnType<typeof workspace>[],
) => ({
  id, username, sur_name, first_name, other_name: null, email: `${username}@example.org`,
  is_active: true, is_superuser: false, must_change_password: false, created_at: iso(400), created_by_id: null,
  roles: roles.map(([name, permissions], i) => ({
    id: i === 0 ? 1 : id * 10 + i, name, description: null,
    permissions: permissions.map((p, j) => ({ id: j + 1, name: p, description: null })),
  })),
  role_names: roles.map(([name]) => name),
  permission_names: roles.flatMap(([, p]) => p),
  workspaces,
  department: { id: 1, name: "Nursing Services" }, unit: { id: 1, name: "Accident and Emergency" },
  ippis_number: `1000${id}`, designation: "Officer",
});

export function createDemoData() {
  const users = {
    staff: person("staff", 1, "Adaeze", "Okafor", [["staff", []]], [
      workspace("staff", "Staff", 1, "person"),
    ]),
    hod: person("hod", 2, "Terhemba", "Iorfa", [["staff", []], ["hod", ["leave:view_department", "leave:review", "leave:recommend"]]], [
      workspace("staff", "Staff", 1, "person"),
      workspace("department", "Department", 2, "people"),
    ]),
    hr: person("hr", 3, "Ngozi", "Eze", [["staff", []], ["hr_admin", ["leave:manage", "leave:approve", "user:manage", "department:view", "department:create", "department:update"]]], [
      workspace("staff", "Staff", 1, "person"),
      workspace("hr", "Human Resources", 2, "people"),
    ]),
    preparer: person("preparer", 4, "Musa", "Bello", [["staff", []], ["finance_officer", ["payslip:upload", "payslip:view_all", "payslip:process", "payslip:review", "payslip:download"]]], [
      workspace("staff", "Staff", 1, "person"),
      workspace("finance", "Finance", 2, "settings"),
    ]),
    approver: person("approver", 5, "Funmi", "Adeyemi", [["staff", []], ["finance_approver", ["payslip:view_all", "payslip:approve", "payslip:reject", "payslip:publish", "payslip:download", "payslip:email"]]], [
      workspace("staff", "Staff", 1, "person"),
      workspace("finance", "Finance", 2, "settings"),
    ]),
    admin: person("admin", 6, "Aondona", "Tyokaa", [["staff", []], ["system_admin", ["user:manage", "role:manage", "audit:view", "department:manage"]]], [
      workspace("staff", "Staff", 1, "person"),
      workspace("hr", "Human Resources", 2, "people"),
      workspace("setup", "Setup", 4, "settings"),
    ]),
  };

  const month = (back: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return { payroll_year: d.getFullYear(), payroll_month: d.getMonth() + 1 };
  };

  const batch = (id: string, back: number, status: string, extra: object = {}) => ({
    id, ...month(back), description: null, original_filename: `payroll-${month(back).payroll_year}-${month(back).payroll_month}.pdf`,
    file_size: 18_400_000, page_count: 1240, status, staff_matched: 1236, unmatched: 0, duplicates: 0, upload_failed: 0,
    pages_unassigned: 0, missing_staff_count: 12, expected_staff_count: 1248, uploaded_by_id: 4, replaces_batch_id: null,
    submitted_at: iso(back * 30 + 3), published_at: status === "PUBLISHED" ? iso(back * 30) : null, created_at: iso(back * 30 + 4), ...extra,
  });

  const payslip = (id: string, back: number, batch_id: string, status = "PUBLISHED", ippis = "10001") => ({
    id, batch_id, user_id: 1, ippis_number: ippis, page_start: 1, page_end: 1, file_size: 48_000, status, version: 1,
    ...month(back), published_at: iso(back * 30), available: status === "PUBLISHED", email_status: "SENT", created_at: iso(back * 30),
  });

  const leave = (id: number, name: string, status: string, start: number, days: number, mine = false) => ({
    id, applicant: { id: mine ? 1 : 20 + id, full_name: name, department_name: "Nursing Services", unit_name: "Accident and Emergency" },
    leave_type_id: 1, leave_type_name: "Annual Leave", start_date: day(start), end_date: day(start + days), working_days: days,
    reason: "Family commitment", status, created_at: iso(2),
  });

  return {
    users,
    batches: [
      batch("b-1", 0, "PROCESSING_COMPLETED", { staff_matched: 1232, unmatched: 2, pages_unassigned: 3 }),
      batch("b-2", 1, "PENDING_APPROVAL"),
      batch("b-3", 2, "PUBLISHED"),
      batch("b-4", 3, "PUBLISHED"),
    ],
    groups: [{ id: "g-1", page_start: 311, page_end: 313, extracted_ippis: "99817", reason: "UNREADABLE", resolution: "OPEN" }],
    payslips: [payslip("p-1", 2, "b-3"), payslip("p-2", 3, "b-4"), payslip("p-3", 0, "b-1", "UNMATCHED", "77410")],
    requests: [
      leave(1, "Adaeze Okafor", "PENDING_REVIEW", 14, 10, true),
      leave(2, "Adaeze Okafor", "APPROVED", -90, 5, true),
      leave(3, "Doose Akaa", "PENDING_REVIEW", 20, 7),
      leave(4, "Ibrahim Sani", "PENDING_RECOMMENDATION", 30, 14),
      leave(5, "Chinwe Obi", "PENDING_APPROVAL", 9, 3),
    ],
    balances: [
      { leave_type_id: 1, leave_type_name: "Annual Leave", entitled_days: 30, used_days: 5, pending_days: 10, remaining_days: 15 },
      { leave_type_id: 2, leave_type_name: "Casual Leave", entitled_days: 7, used_days: 2, pending_days: 0, remaining_days: 5 },
      { leave_type_id: 3, leave_type_name: "Study Leave", entitled_days: 14, used_days: 0, pending_days: 0, remaining_days: 14 },
    ],
    leaveTypes: [
      { id: 1, name: "Annual Leave", number_of_days: 30, multiple_times: true, description: "Yearly entitlement" },
      { id: 2, name: "Casual Leave", number_of_days: 7, multiple_times: true, description: "Short absences" },
      { id: 3, name: "Study Leave", number_of_days: 14, multiple_times: false, description: "Examinations and courses" },
    ],
    holidays: [
      { id: 1, name: "New Year's Day", start_date: `${now.getFullYear()}-01-01`, end_date: `${now.getFullYear()}-01-01`, is_recurring: true, holiday_type: "PUBLIC", description: "" },
      { id: 2, name: "Christmas", start_date: `${now.getFullYear()}-12-25`, end_date: `${now.getFullYear()}-12-26`, is_recurring: true, holiday_type: "PUBLIC", description: "" },
    ],
    departments: ["Nursing Services", "Finance and Accounts", "Human Resources", "Laboratory"].map((name, i) => ({ id: i + 1, name, description: null as string | null, created_at: iso(500), updated_at: iso(30) })),
    units: [
      { id: 1, name: "Accident and Emergency", description: null, department_id: 1 },
      { id: 2, name: "Payroll", description: null, department_id: 2 },
    ],
    onboarding: [{ id: 1, original_filename: "new-staff.csv", status: "COMPLETED", total_records: 40, success_count: 38, failure_count: 2, error_report_url: null, credentials_report_url: null, created_at: iso(6) }],
  };
}
export type DemoData = ReturnType<typeof createDemoData>;
