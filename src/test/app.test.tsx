import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "@/api/api";
import { routes } from "@/app/router";
import * as download from "@/lib/download";
import { queryClient } from "@/lib/queryClient";
import { authKeys } from "@/modules/auth/useAuth";
import { staffKeys } from "@/modules/staff/hooks";
import { createMockApiAdapter, createTestFixtures } from "./mockApi";

let requests: string[] = [];

beforeEach(() => {
  sessionStorage.clear();
  requests = [];
  const mockApi = createMockApiAdapter(sessionStorage);
  api.defaults.adapter = (config) => {
    requests.push(config.url ?? "");
    return mockApi(config);
  };
});
afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function open(path: string, as?: string) {
  if (as) sessionStorage.setItem("test-user", as);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const heading = (name: string) => screen.findByRole("heading", { name }, { timeout: 10_000 });

async function signIn(username: string) {
  await userEvent.type(await screen.findByLabelText("Username"), username);
  await userEvent.type(screen.getByLabelText("Password"), "test-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("routing and access", () => {
  it("sends a signed-out visitor to login, then back to the page they wanted", async () => {
    const router = open("/payslips/p-1");
    await waitFor(() => expect(router.state.location.pathname).toBe("/auth/login"));
    await signIn("staff");
    await heading("Payslip");
    expect(router.state.location.pathname).toBe("/payslips/p-1");
  });

  it("redirects to login when the backend cannot be reached", async () => {
    api.defaults.adapter = async (config) => {
      requests.push(config.url ?? "");
      throw new AxiosError("Network Error", "ERR_NETWORK", config);
    };

    const router = open("/dashboard/staff");

    await heading("Sign in to your account");
    expect(router.state.location.pathname).toBe("/auth/login");
    expect(requests.filter((url) => url.includes("/users/me"))).toHaveLength(1);
  });

  it("lands on the Staff Dashboard after login, even for an administrator", async () => {
    const router = open("/auth/login");
    await signIn("admin");
    await heading("Staff Dashboard");
    expect(router.state.location.pathname).toBe("/dashboard/staff");
  });

  it("hides management navigation from staff-only users", async () => {
    open("/", "staff");
    await heading("Staff Dashboard");
    expect(screen.queryByText("Workspaces")).toBeNull();
    expect(screen.queryByText("Management")).toBeNull();
  });

  it("shows management navigation to users with another role", async () => {
    open("/dashboard/department", "hod");
    await heading("Department Dashboard");
    expect(screen.getByText("Management")).toBeTruthy();
  });

  it("opens a permission-restricted page and lets the API answer the request", async () => {
    open("/payslips/batches", "staff");
    await heading("Payroll Batches");
    await waitFor(() => expect(requests.some((url) => url.includes("/payslips/batches"))).toBe(true));
  });

  it.each([
    ["/dashboard/hr", "staff", "HR Dashboard"],
    ["/dashboard/department", "hr", "Department Dashboard"],
    ["/dashboard/finance", "admin", "Finance Dashboard"],
    ["/dashboard/admin", "hod", "Setup"],
    ["/admin", "staff", "Setup"],
  ])("blocks direct access to %s without a workspace grant", async (path, username, title) => {
    open(path, username);
    await screen.findByRole("heading", { name: "You do not have access to this page" });
    expect(screen.queryByText(title)).toBeNull();
    expect(screen.queryByRole("button", { name: "Bulk Onboarding" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Register User" })).toBeNull();
    expect(requests).toEqual(["/api/v1/users/me"]);
  });

  it("checks workspace membership when returning to a dashboard after login", async () => {
    open("/dashboard/hr");
    await signIn("staff");
    await heading("You do not have access to this page");
    await userEvent.click(screen.getByRole("link", { name: "Back to Staff Dashboard" }));
    await heading("Staff Dashboard");
  });

  it.each([
    [9, "staff", "Good morning, Okafor!"],
    [12, "hr", "Good afternoon, Eze!"],
    [18, "admin", "Good evening, Tyokaa!"],
  ] as const)("greets the signed-in user at %i local time", async (hour, username, greeting) => {
    vi.setSystemTime(new Date(2026, 11, 27, hour));
    open("/dashboard/staff", username);
    const title = await heading("Staff Dashboard");
    expect(title.nextElementSibling?.textContent).toBe(greeting);
    expect(screen.queryByText(/Sample dashboard data/)).toBeNull();
    expect(screen.queryByText("My leave and payslip activity")).toBeNull();
  });

  it("counts the payslips available to the staff member in the dashboard header", async () => {
    open("/dashboard/staff", "staff");
    const title = await heading("Staff Dashboard");
    const pill = await screen.findByText("1 payslip");
    expect(pill.closest("[data-slot=badge]")).toBeTruthy();
    // The pill sits in the header's actions slot, beside the greeting.
    expect(title.closest("div")?.parentElement?.contains(pill)).toBe(true);
    await waitFor(() => expect(requests).toContain("/api/v1/payslips/me"));
  });

  it("filters the delivery chart and history across payslip pages", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    const [slip] = createTestFixtures().payslips;
    api.defaults.adapter = async (config) => {
      const response = await mockApi(config);
      if (config.url !== "/api/v1/payslips/me") return response;
      const page = config.params.page;
      const older = { ...slip, id: "p-2", payroll_year: 2025, email_status: "FAILED", available: false };
      return { ...response, data: { items: [page === 1 ? slip : older], total: 2, page_size: 1, page } };
    };
    open("/dashboard/staff", "staff");
    await screen.findByText("50% sent");
    await userEvent.click(screen.getByRole("button", { name: "Available 1" }));
    expect(screen.getByText("100% sent")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "All payslips 2" }));
    await userEvent.selectOptions(screen.getByLabelText("Payroll year"), "2025");
    expect(screen.getByText("0% sent")).toBeTruthy();
    const search = screen.getByRole("searchbox");
    await userEvent.type(search, "Jan");
    expect(screen.getByText("No matching payslips.")).toBeTruthy();
    await userEvent.clear(search);
    expect(screen.getByRole("link", { name: "View October 2025 payslip" }).getAttribute("href")).toBe("/payslips/p-2");
  });

  it("uses the username when the staff member has no first name", async () => {
    const { staff } = createTestFixtures().users;
    queryClient.setQueryData(authKeys.me, { ...staff, first_name: " " });
    open("/dashboard/staff", "staff");
    await screen.findByText(/^Good (morning|afternoon|evening), staff!$/);
  });

  it.each([
    ["/dashboard/department", "hod", "Department Dashboard", "Department leave queue"],
    ["/dashboard/hr", "admin", "HR Dashboard", "Staff by department"],
    ["/dashboard/finance", "preparer", "Finance Dashboard", "Payroll batch activity"],
    // The admin workspace has no activity list; "shows live setup totals" covers it.
  ])("shows %s with workspace-specific dashboard content", async (path, username, title, section) => {
    open(path, username);
    await heading(title);
    expect(await screen.findByText(section)).toBeTruthy();
  });

  it("shows pending account activations on the Accounts page", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    api.defaults.adapter = async (config) => {
      const response = await mockApi(config);
      if (config.url !== "/api/v1/onboarding/activations") return response;
      return {
        ...response,
        data: {
          total: 1,
          items: [
            {
              user_id: 45,
              username: "jdoe",
              email: "john@example.com",
              batch_id: 10,
              is_active: true,
              activation_method: "EMAIL_TOKEN",
              must_change_password: false,
              temporary_password_expires_at: null,
              temporary_password_claimed_at: null,
              activation_status: "PENDING",
              activation_issued_at: "2026-12-24T10:00:00Z",
              activation_sent_at: "2026-12-24T10:00:00Z",
              activation_expires_at: "2026-12-31T10:00:00Z",
              activated_at: null,
              has_valid_token: true,
            },
          ],
        },
      };
    };

    open("/admin/accounts", "admin");
    expect(await screen.findByText("jdoe")).toBeTruthy();
    expect(screen.getByText("john@example.com")).toBeTruthy();
    expect(screen.getByRole("row", { name: /jdoe/ }).textContent).toContain("Pending");

    // The row action reads the account's state from its own endpoint.
    await userEvent.click(screen.getByRole("button", { name: "View" }));
    expect(
      await screen.findByRole("heading", { name: "Activation status: jdoe" }),
    ).toBeTruthy();
    expect(await screen.findByText("Email token")).toBeTruthy();
  });

  it("searches and pages through pending accounts", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    const calls: Record<string, unknown>[] = [];
    api.defaults.adapter = async (config) => {
      const response = await mockApi(config);
      if (config.url !== "/api/v1/onboarding/activations") return response;
      calls.push(config.params);
      const { skip, search } = config.params;
      const username = search ? "match" : `user${skip}`;
      return {
        ...response,
        data: {
          total: search ? 1 : 11,
          items: [{ user_id: skip + 1, username, email: null, activation_status: "PENDING" }],
        },
      };
    };

    open("/admin/accounts", "admin");
    await screen.findByText("user0");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("user10");
    expect(calls.at(-1)).toMatchObject({ status: "PENDING", skip: 10, limit: 10 });

    // A new search starts again from the first page.
    await userEvent.type(screen.getByRole("searchbox", { name: "Search accounts" }), "staff");
    await screen.findByText("match");
    expect(calls.at(-1)).toMatchObject({ search: "staff", status: "PENDING", skip: 0, limit: 10 });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();

    // The status filter keeps the search term.
    Element.prototype.scrollIntoView = () => {};
    screen.getByRole("combobox", { name: "Filter by status" }).focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await screen.findByRole("option", { name: "Expired" }));
    await waitFor(() =>
      expect(calls.at(-1)).toMatchObject({ search: "staff", status: "EXPIRED", skip: 0 }),
    );
  });

  it("changes the password in a dialog without leaving the Staff Dashboard", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    const bodies: unknown[] = [];
    api.defaults.adapter = async (config) => {
      if (config.url !== "/api/v1/auth/change-password") return mockApi(config);
      bodies.push(JSON.parse(config.data));
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    };

    const router = open("/dashboard/staff", "staff");
    await userEvent.click(await screen.findByRole("button", { name: "Change password" }));
    await userEvent.type(screen.getByLabelText("Current password"), "old-password");
    await userEvent.type(screen.getByLabelText("New password"), "new-password");
    await userEvent.type(screen.getByLabelText("Confirm new password"), "different-password");
    await userEvent.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("The two passwords do not match.")).toBeTruthy();
    expect(bodies).toHaveLength(0);

    await userEvent.clear(screen.getByLabelText("Confirm new password"));
    await userEvent.type(screen.getByLabelText("Confirm new password"), "new-password");
    await userEvent.click(screen.getByRole("button", { name: "Update password" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bodies).toEqual([{ current_password: "old-password", new_password: "new-password" }]);
    expect(router.state.location.pathname).toBe("/dashboard/staff");
  });

  it("shows more staff details in a drawer from the profile icon", async () => {
    open("/dashboard/staff", "staff");
    await userEvent.click(await screen.findByRole("button", { name: "View profile" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Your staff record.")).toBeTruthy();
    for (const name of ["Employment", "Workspaces", "Permissions available"]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    }
    for (const label of ["Sex", "Date of birth", "File number", "Date of confirmation"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it("registers a staff member from HR and displays a dismissible temporary password", async () => {
    open("/dashboard/hr", "hr");
    await userEvent.click(await screen.findByRole("button", { name: "Register User" }));
    await userEvent.type(screen.getByLabelText("Surname"), "Okoro");
    await userEvent.type(screen.getByLabelText("First name"), "Jane");
    await userEvent.type(screen.getByLabelText("Username"), "jokoro");
    await userEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("mock-only-password")).toBeTruthy();
    expect(screen.getByText("jokoro")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("mock-only-password")).toBeNull();
  });

  it("keeps registration open on errors and retries with email and the selected unit", async () => {
    queryClient.setQueryData(staffKeys.departments, [{ id: 1, name: "Nursing" }, { id: 2, name: "Dental" }]);
    queryClient.setQueryData(staffKeys.units, [{ id: 3, department_id: 1, name: "Ward A" }]);
    open("/dashboard/hr", "hr");
    await userEvent.click(await screen.findByRole("button", { name: "Register User" }));
    await userEvent.type(screen.getByLabelText("Surname"), "Okoro");
    await userEvent.type(screen.getByLabelText("First name"), "Jane");
    await userEvent.type(screen.getByLabelText("Username"), "staff");
    await userEvent.type(screen.getByLabelText("Email"), "jane@example.org");
    await userEvent.selectOptions(screen.getByLabelText("Department"), "1");
    await userEvent.selectOptions(screen.getByLabelText("Unit"), "3");
    await userEvent.selectOptions(screen.getByLabelText("Department"), "2");
    expect(screen.queryByRole("option", { name: "Ward A" })).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Department"), "1");
    await userEvent.selectOptions(screen.getByLabelText("Unit"), "3");
    await userEvent.click(screen.getByRole("button", { name: "Register" }));
    expect(await screen.findByText("Username already exists.")).toBeTruthy();

    await userEvent.type(screen.getByLabelText("Username"), "123");
    await userEvent.click(screen.getByRole("button", { name: "Register" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(requests.filter((url) => url.endsWith("/auth/register"))).toHaveLength(2);
    expect(screen.queryByText("mock-only-password")).toBeNull();
  });

  it("submits staff bulk uploads from the HR dashboard", async () => {
    open("/dashboard/hr", "hr");
    await userEvent.click(await screen.findByRole("button", { name: "Bulk Onboarding" }));
    const file = new File(["username\nexample"], "staff.csv", { type: "text/csv" });
    const input = screen.getByLabelText<HTMLInputElement>("CSV or Excel file");
    await userEvent.upload(input, file);
    expect(input.files?.[0]).toBe(file);
    expect(input.name).toBe("file");
    // jsdom's native required check cannot see user-event's simulated FileList.
    fireEvent.submit(input.form!);

    await waitFor(() => expect(requests).toContain("/api/v1/onboarding/bulk-upload"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps the template and upload history on Onboarding without a second upload button", async () => {
    open("/staff/onboarding", "hr");
    await screen.findByText("No uploads yet");
    expect(screen.getByRole("button", { name: "Template" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Bulk (upload|Onboarding)/ })).toBeNull();
  });

  it("opens employee actions from the row menu and protects the current account", async () => {
    open("/staff/employees", "admin");
    const menu = await screen.findByRole("button", { name: "Actions for hod" });
    expect(screen.queryByRole("button", { name: "Add role" })).toBeNull();
    await userEvent.click(menu);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Add role" }));
    await screen.findByRole("dialog", { name: "Add a role to Terhemba Iorfa" });
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(menu);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Grant superuser" }));
    await screen.findByRole("dialog", { name: "Grant superuser for Terhemba Iorfa?" });
    expect(requests).not.toContain("/api/v1/users/2/superuser");
    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(requests).toContain("/api/v1/users/2/superuser"));
    await userEvent.click(await screen.findByRole("button", { name: "Actions for admin" }));
    await screen.findByRole("menuitem", { name: "Add role" });
    expect(screen.queryByRole("menuitem", { name: /superuser/i })).toBeNull();
  });

  it("exports the filtered employee list across pages as CSV", async () => {
    const save = vi.spyOn(download, "saveBlob").mockImplementation(() => {});
    const mockApi = createMockApiAdapter(sessionStorage);
    const { hod } = createTestFixtures().users;
    api.defaults.adapter = async (config) => {
      if (config.url !== "/api/v1/users" || config.params.search !== "hod") return mockApi(config);
      const person = config.params.skip === 0 ? hod : {
        ...hod, id: 30, username: "hod2", sur_name: '=Example, "Name"',
      };
      return { config, data: { total: 2, items: [person] }, status: 200, statusText: "OK", headers: {} };
    };
    open("/staff/employees", "admin");
    await userEvent.type(await screen.findByRole("searchbox"), "hod{Enter}");
    await screen.findByText("2 employees");
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const [file, filename] = save.mock.calls[0];
    expect(filename).toBe("employees.csv");
    const csv = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsText(file);
    });
    expect(csv.split("\r\n")).toHaveLength(3);
    expect(csv).toContain('"Terhemba Iorfa","hod"');
    expect(csv).toContain(`"'=Example, ""Name"" Iorfa","hod2"`);
  });

  it("only revokes an employee's role after confirmation", async () => {
    open("/staff/employees", "admin");
    const remove = { name: "Remove hod from hod" };
    const revokeUrl = "/api/v1/rbac/users/2/roles/21";
    await userEvent.click(await screen.findByRole("button", remove));
    await screen.findByRole("dialog", { name: "Revoke the hod role?" });
    expect(screen.getByText(/Terhemba Iorfa \(@hod\)/)).toBeTruthy();
    expect(requests).not.toContain(revokeUrl);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(requests).not.toContain(revokeUrl);
    expect(screen.queryByRole("button", { name: "Remove staff from hod" })).toBeNull();
    await userEvent.click(screen.getByRole("button", remove));
    await userEvent.click(screen.getByRole("button", { name: "Revoke role" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(requests.filter((url) => url === revokeUrl)).toHaveLength(1);
    await waitFor(() => expect(screen.queryByRole("button", remove)).toBeNull());
  });

  it("searches and pages through employees using the same users endpoint", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    const { staff, hod } = createTestFixtures().users;
    const people = [hod, ...Array.from({ length: 11 }, (_, i) => ({
      ...staff, id: 100 + i, username: `nurse-${i + 1}`,
    }))];
    const queries: unknown[] = [];
    api.defaults.adapter = async (config) => {
      if (config.url !== "/api/v1/users" || config.method !== "get") return mockApi(config);
      queries.push(config.params);
      const { search, skip, limit } = config.params;
      const matches = people.filter((p) => p.username.includes(search));
      const data = { total: matches.length, items: matches.slice(skip, skip + limit) };
      return { config, data, status: 200, statusText: "OK", headers: {} };
    };

    open("/staff/employees", "hr");
    await screen.findByText("12 employees");
    expect(queries[0]).toEqual({ search: "", skip: 0, limit: 10 });
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Page 2 of 2");

    const input = screen.getByRole("searchbox", { name: "Search employees" });
    await userEvent.type(input, " nurse {Enter}");
    await screen.findByText("11 employees");
    expect(queries.at(-1)).toEqual({ search: "nurse", skip: 0, limit: 10 });
    expect(screen.getByText("nurse-1")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("nurse-11");
    expect(queries.at(-1)).toEqual({ search: "nurse", skip: 10, limit: 10 });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next" }).disabled).toBe(true);

    await userEvent.type(input, "missing");
    await screen.findByText("No matching employees");
    expect(queries.at(-1)).toEqual({ search: "nurse missing", skip: 0, limit: 10 });
    await userEvent.clear(input);
    await screen.findByText("12 employees");
    expect(screen.getByText("Page 1 of 2")).toBeTruthy();
  });

  it("uploads an Excel file from Setup and shows the location import counts", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    const uploads: FormData[] = [];
    api.defaults.adapter = async (config) => {
      if (config.method !== "post" || config.url !== "/api/v1/locations/upload") return mockApi(config);
      uploads.push(config.data);
      const data = {
        states_created: 2, states_existing: 1, local_govts_created: 15,
        local_govts_existing: 3, duplicate_rows: 4,
      };
      return { config, data, status: 200, statusText: "OK", headers: {} };
    };

    open("/dashboard/admin", "admin");
    await userEvent.click(await screen.findByRole("button", { name: "Upload locations" }));
    const input = screen.getByLabelText<HTMLInputElement>("Excel file");
    const file = new File(["workbook"], "locations.xlsx");
    await userEvent.upload(input, file);
    fireEvent.submit(input.form!);
    await heading("Location import complete");
    expect(uploads).toHaveLength(1);
    expect(uploads[0].get("file")).toBe(file);
    expect(screen.getByText("LGAs created").nextElementSibling?.textContent).toBe("15");
    expect(screen.getByText("Duplicate rows skipped").nextElementSibling?.textContent).toBe("4");
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await userEvent.click(screen.getByRole("button", { name: "Upload locations" }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Upload" }).disabled).toBe(true);
  });

  it("blocks oversized location uploads locally and displays server row errors", async () => {
    const mockApi = createMockApiAdapter(sessionStorage);
    api.defaults.adapter = async (config) => {
      if (config.url !== "/api/v1/locations/upload") return mockApi(config);
      requests.push(config.url);
      const data = { detail: [{ row: 3, field: "lga_name", error: "Name is too short" }] };
      throw new AxiosError("Invalid row", undefined, config, null, {
        config, data, status: 422, statusText: "Unprocessable Entity", headers: {},
      });
    };
    open("/dashboard/admin", "admin");
    await userEvent.click(await screen.findByRole("button", { name: "Upload locations" }));
    const input = screen.getByLabelText<HTMLInputElement>("Excel file");
    await userEvent.upload(input, new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.xlsx"));
    fireEvent.submit(input.form!);
    await screen.findByText("The file exceeds the 2 MB limit.");
    expect(requests).toHaveLength(0);
    await userEvent.upload(input, new File(["workbook"], "locations.xls"));
    fireEvent.submit(input.form!);
    await screen.findByText(/Row 3 \(lga_name\).*Name is too short/);
    expect(requests).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows live setup totals in a four-column card grid", async () => {
    open("/dashboard/admin", "admin");

    for (const label of ["Total Roles", "Total Permissions", "Total departments", "Total units"]) {
      await screen.findByText(label);
    }
    await waitFor(() => expect(screen.getAllByText("0")).toHaveLength(4));

    const stats = screen.getByRole("group", { name: "Setup totals" });
    expect(stats.className).toContain("xl:grid-cols-4");
    expect(requests).toEqual(expect.arrayContaining([
      expect.stringContaining("/rbac/roles"),
      expect.stringContaining("/rbac/permissions"),
      expect.stringContaining("/department"),
      expect.stringContaining("/units"),
    ]));
  });

  it("looks a user up by IPPIS number and shows their roles and permissions", async () => {
    open("/dashboard/admin", "admin");

    await userEvent.type(await screen.findByLabelText("IPPIS number"), "10002");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("Terhemba Iorfa")).toBeTruthy();
    expect(await screen.findByText("Roles (2)")).toBeTruthy();
    expect(await screen.findByText("leave:review")).toBeTruthy();
    // The staff role is required, so only the other role can be revoked.
    expect(await screen.findByRole("button", { name: "Revoke hod from hod" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revoke staff from hod" })).toBeNull();
    await waitFor(() =>
      expect(requests.some((url) => url.includes("/users/search"))).toBe(true),
    );
  });

  it("revokes a role from its pill in the user lookup", async () => {
    open("/dashboard/admin", "admin");

    await userEvent.type(await screen.findByLabelText("IPPIS number"), "10002");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await userEvent.click(await screen.findByRole("button", { name: "Revoke hod from hod" }));
    await userEvent.click(await screen.findByRole("button", { name: "Revoke" }));

    expect(await screen.findByText("Roles (1)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revoke hod from hod" })).toBeNull();
    expect(screen.queryByText("leave:review")).toBeNull();
    expect(requests).toEqual(
      expect.arrayContaining([expect.stringContaining("/rbac/users/2/roles/")]),
    );
  });

  it("says so when no user holds the IPPIS number searched for", async () => {
    open("/dashboard/admin", "admin");

    await userEvent.type(await screen.findByLabelText("IPPIS number"), "999999");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText(/No user holds IPPIS number/)).toBeTruthy();
  });

  it("does not show one user's data to the next", async () => {
    open("/dashboard/staff", "preparer");
    await heading("Staff Dashboard");
    await userEvent.click(screen.getByRole("button", { name: "Account menu" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /log out/i }));
    await screen.findByLabelText("Username");
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });
});

describe("payroll workflow", () => {
  it("lets a second officer approve a submitted batch", async () => {
    open("/payslips/batches/b-2", "approver");
    await userEvent.click(await screen.findByRole("button", { name: "Approve" }, { timeout: 10_000 }));
    await screen.findByRole("button", { name: "Publish" });
  });

  it("shows action controls and delegates authorization to the API", async () => {
    open("/payslips/batches/b-2", "preparer");
    await screen.findByText("Approval history", undefined, { timeout: 10_000 });
    expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  });
});
