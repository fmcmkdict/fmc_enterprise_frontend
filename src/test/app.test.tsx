import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import api from "@/api/api";
import { routes } from "@/app/router";
import { queryClient } from "@/lib/queryClient";
import { createMockApiAdapter } from "./mockApi";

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
    expect(screen.queryByRole("link", { name: "Finance Dashboard" })).toBeNull();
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

  it("allows dashboard routes independently of client permission checks", async () => {
    open("/dashboard/admin", "hod");
    await heading("Setup");
  });

  it.each([
    ["/dashboard/staff", "Staff Dashboard", "My leave and payslip activity"],
    ["/dashboard/department", "Department Dashboard", "Department leave queue"],
    ["/dashboard/hr", "HR Dashboard", "Staff and onboarding"],
    ["/dashboard/finance", "Finance Dashboard", "Payroll batch activity"],
    ["/dashboard/admin", "Setup", "Organization setup"],
  ])("shows %s with workspace-specific dashboard content", async (path, title, section) => {
    open(path, "admin");
    await heading(title);
    expect(await screen.findByText(section)).toBeTruthy();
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
