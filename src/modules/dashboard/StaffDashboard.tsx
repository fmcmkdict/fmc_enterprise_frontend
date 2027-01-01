import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  CalendarDays,
  Fingerprint,
  KeyRound,
  Layers,
  Mail,
  UserRound,
} from "lucide-react";
import { workspaces } from "@/app/workspaces";
import { Pagination } from "@/components/shared/DataTable";
import { QueryState } from "@/components/shared/States";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  formatDate,
  formatSize,
  fullName,
  monthName,
  periodLabel,
  titleCase,
} from "@/lib/format";
import { ChangePasswordDialog } from "@/modules/auth/ChangePasswordDialog";
import type { AuthUser } from "@/modules/auth/types";
import { useUser } from "@/modules/auth/useAuth";
import { useMyPayslipHistory } from "@/modules/payslips/hooks";
import type { Payslip } from "@/modules/payslips/types";
import { DashboardSearchInput } from "./DashboardSearchInput";
import { DeliveryOverview } from "./DeliveryOverview";

function currentGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Greeting({ user }: { user: AuthUser }) {
  const name = user.first_name?.trim() || user.username?.trim();
  const [greeting, setGreeting] = useState(currentGreeting);

  useEffect(() => {
    const timer = window.setInterval(
      () => setGreeting(currentGreeting()),
      60_000,
    );
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="min-w-0">
      <h1 className="text-muted-foreground text-xs font-medium">
        {workspaces.staff.label}
      </h1>
      <p className="mt-0.5 text-xl font-medium tracking-tight wrap-anywhere @xl:text-2xl">
        {name ? `${greeting}, ${name}!` : `${greeting}!`}
      </p>
    </div>
  );
}

function Updates({ slips }: { slips: Payslip[] }) {
  const recent = slips.filter((p) => p.published_at).slice(0, 3);
  return (
    <Popover>
      <PopoverTrigger
        className="bg-card hover:bg-muted grid size-9 place-items-center rounded-full"
        aria-label="Payslip updates"
      >
        <Bell className="size-4" />
      </PopoverTrigger>
      <PopoverContent align="end" className="text-xs">
        <h2 className="mb-2 text-sm font-medium">Recent publications</h2>
        {recent.length === 0 && <p>No publications to show.</p>}
        {recent.map((p) => (
          <Link
            key={p.id}
            to={`/payslips/${p.id}`}
            className="hover:text-primary flex justify-between border-t py-2"
          >
            {periodLabel(p.payroll_year, p.payroll_month)}
            <span className="text-muted-foreground">
              {formatDate(p.published_at)}
            </span>
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}

const filters = [
  { label: "All payslips", color: "bg-[#e6d6eb]", matches: () => true },
  {
    label: "Available",
    color: "bg-[#cddfec]",
    matches: (p: Payslip) => p.available,
  },
  {
    label: "Email sent",
    color: "bg-[#f9d778]",
    matches: (p: Payslip) => p.email_status === "SENT",
  },
];

function PayslipHistory({ slips, empty }: { slips: Payslip[]; empty: string }) {
  const [page, setPage] = useState(1);
  const size = 5;
  const current = Math.max(1, Math.min(page, Math.ceil(slips.length / size)));

  return (
    <section aria-label="Payslip history">
      <table className="w-full border-separate border-spacing-y-1.5 text-left">
        <thead>
          <tr className="text-muted-foreground [&>th]:pb-1 [&>th]:font-medium">
            <th className="pl-3">Period</th>
            <th className="hidden @md/main:table-cell">Email</th>
            <th className="hidden @xl/main:table-cell">Size</th>
            <th>Status</th>
            <th className="hidden @sm/main:table-cell">Published</th>
            <th>
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {!slips.length && (
            <tr>
              <td
                colSpan={6}
                className="bg-card text-muted-foreground rounded-xl p-6 text-center"
              >
                {empty}
              </td>
            </tr>
          )}
          {slips.slice((current - 1) * size, current * size).map((p) => {
            const period = periodLabel(p.payroll_year, p.payroll_month);
            return (
              <tr key={p.id} className="bg-card hover:bg-accent [&>td]:py-2">
                <td className="rounded-l-xl pl-3">
                  <Link
                    className="inline-flex items-center gap-1.5 font-medium hover:underline"
                    to={`/payslips/${p.id}`}
                  >
                    <FileText aria-hidden="true" className="size-3.5" />{" "}
                    {period}
                  </Link>
                </td>
                <td className="hidden @md/main:table-cell">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-zinc-900 ${p.email_status === "SENT" ? "bg-[#cddfec]" : "bg-[#e6d6eb]"}`}
                  >
                    <Mail aria-hidden="true" className="size-3" />{" "}
                    {p.email_status ? titleCase(p.email_status) : "—"}
                  </span>
                </td>
                <td className="hidden @xl/main:table-cell">
                  {formatSize(p.file_size)}
                </td>
                <td>
                  <span
                    className={`inline-flex items-center gap-1.5 ${p.available ? "text-emerald-700 dark:text-emerald-300" : "text-amber-800 dark:text-amber-300"}`}
                  >
                    <span className="size-1.5 rounded-full bg-current" />
                    {p.available ? "Available" : "Unavailable"}
                  </span>
                </td>
                <td className="hidden @sm/main:table-cell">
                  {formatDate(p.published_at)}
                </td>
                <td className="rounded-r-xl pr-2">
                  <Link
                    aria-label={`View ${period} payslip`}
                    to={`/payslips/${p.id}`}
                    className="hover:text-primary ml-auto grid size-6 place-items-center"
                  >
                    <ArrowUpRight className="size-4" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination
        page={current}
        pageSize={size}
        total={slips.length}
        onChange={setPage}
      />
    </section>
  );
}

function StaffProfile({ user, slips }: { user: AuthUser; slips: Payslip[] }) {
  const initials = [user.first_name, user.sur_name]
    .map((s) => s?.trim()[0])
    .join("");
  const details = [
    { label: "Department", value: user.department?.name, icon: Building2 },
    { label: "Unit", value: user.unit?.name, icon: Layers },
    { label: "IPPIS number", value: user.ippis_number, icon: Fingerprint },
    { label: "Email", value: user.email, icon: Mail },
    { label: "Username", value: user.username, icon: UserRound },
    {
      label: "Account created",
      value: formatDate(user.created_at),
      icon: CalendarDays,
    },
  ]
    .filter(({ value }) => value)
    .slice(0, 4);

  return (
    <aside
      aria-label="Staff profile"
      className="flex min-w-0 flex-col gap-5 rounded-2xl bg-[#eaeaec] p-5 dark:bg-zinc-800"
    >
      <div className="text-center">
        <div
          aria-hidden="true"
          className="relative mx-auto grid size-18 place-items-center rounded-full bg-[#cddfec] text-2xl font-medium text-slate-800 ring-2 ring-white/70"
        >
          {(initials || user.username[0])?.toUpperCase()}
          {user.is_active && (
            <span className="absolute right-1 bottom-1 size-3.5 rounded-full border-2 border-white bg-emerald-500" />
          )}
        </div>
        <h2 className="mt-3 text-base font-medium tracking-tight wrap-anywhere">
          {fullName(user).trim() || user.username}
        </h2>
        <p className="text-muted-foreground mt-0.5 wrap-anywhere">
          {user.designation || `@${user.username}`}
        </p>
        <div className="mt-4 flex justify-center gap-2 text-zinc-900 [&>*]:grid [&>*]:h-8 [&>*]:w-12 [&>*]:cursor-pointer [&>*]:place-items-center [&>*]:rounded-full [&>*:hover]:brightness-95">
          <Link
            to="/profile"
            aria-label="View profile"
            title="View profile"
            className="bg-[#f9d778]"
          >
            <UserRound className="size-4" />
          </Link>
          <ChangePasswordDialog
            trigger={
              <button
                type="button"
                aria-label="Change password"
                title="Change password"
                className="bg-[#e6d6eb]"
              >
                <KeyRound className="size-4" />
              </button>
            }
          />
          {/* <Link to="/payslips" aria-label="Open payslips" title="Open payslips" className="bg-[#cddfec]"><FileText className="size-4" /></Link> */}
        </div>
      </div>
      <section className="border-foreground/10 flex-1 border-t pt-4">
        <h3 className="mb-4 text-sm font-medium">Staff details</h3>
        <dl className="grid gap-4">
          {details.map(({ label, value, icon: Icon }) => (
            <div key={label} className="relative pl-10">
              <dt className="text-muted-foreground text-[11px]">
                <span className="bg-card/70 absolute top-0.5 left-0 grid size-7 place-items-center rounded-full">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                {label}
              </dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <PayrollTimeline slips={slips} />
    </aside>
  );
}

function PayrollTimeline({ slips }: { slips: Payslip[] }) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const counts = Array.from(
    { length: 12 },
    (_, i) =>
      slips.filter((p) => p.payroll_year === year && p.payroll_month === i + 1)
        .length,
  );
  const max = Math.max(1, ...counts);
  return (
    <section className="border-foreground/10 border-t pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Payslips</h3>
        <div className="flex items-center gap-1 tabular-nums">
          <button
            aria-label="Previous year"
            className="p-1"
            onClick={() => setYear(year - 1)}
          >
            <ChevronLeft className="size-4" />
          </button>
          {year}
          <button
            aria-label="Next year"
            className="p-1"
            onClick={() => setYear(year + 1)}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <ol className="mt-3 flex justify-between">
        {counts.map((count, i) => (
          <li
            key={i}
            title={`${monthName(i + 1)}: ${count}`}
            className="flex flex-col items-center gap-2 text-[10px]"
          >
            <span className="flex h-10 items-center">
              <span
                className={`w-1 rounded-full ${count ? "bg-foreground" : "bg-foreground/20"}`}
                style={{ height: count ? `${(count / max) * 100}%` : 4 }}
              />
            </span>
            <span aria-hidden="true">{monthName(i + 1)[0]}</span>
            <span className="sr-only">
              {monthName(i + 1)} {count}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function StaffDashboard() {
  const { user } = useUser();
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [filter, setFilter] = useState(0);
  const query = useMyPayslipHistory();
  if (!user) return null;

  const total = query.data?.length;
  const slips = query.data ?? [];
  const years = [
    ...new Set(slips.map((p) => p.payroll_year).filter((y) => y != null)),
  ].sort((a, b) => b - a);
  const term = search.toLowerCase().trim();
  const matching = slips.filter(
    (p) =>
      (!year || p.payroll_year === Number(year)) &&
      periodLabel(p.payroll_year, p.payroll_month).toLowerCase().includes(term),
  );
  const visible = matching.filter(filters[filter].matches);

  return (
    <div className="@container -m-4 flex-1 bg-[#f6f6f7] p-3 text-xs text-zinc-900 md:-m-6 md:p-4 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_30%]">
        <div className="@container/main min-w-0 space-y-4 @3xl:p-1">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Greeting user={user} />
            <div className="flex flex-wrap items-center gap-2">
              {total !== undefined && (
                <Badge
                  variant="secondary"
                  className="bg-card gap-1.5 rounded-full px-3 py-2 font-normal"
                >
                  <FileText aria-hidden="true" />
                  {total.toLocaleString("en-NG")}{" "}
                  {total === 1 ? "payslip" : "payslips"}
                </Badge>
              )}
              <DashboardSearchInput
                aria-label="Search payslips by period"
                placeholder="Search period"
                className="w-36"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {query.data && <Updates slips={slips} />}
            </div>
          </header>
          <QueryState query={query}>
            {() => (
              <>
                <div
                  className="grid grid-cols-3 gap-2 @lg/main:gap-3"
                  role="group"
                  aria-label="Filter payslips"
                >
                  {filters.map(({ label, color, matches }, i) => (
                    <button
                      key={label}
                      aria-pressed={filter === i}
                      onClick={() => setFilter(i)}
                      className={`${color} flex cursor-pointer items-center justify-between gap-1 rounded-xl p-2.5 text-left text-zinc-900 transition hover:brightness-95 @max-md/main:aria-pressed:ring-2 @max-md/main:aria-pressed:ring-zinc-500 @lg/main:p-3.5`}
                    >
                      <span>
                        <span className="block text-[11px] @lg/main:text-xs">
                          {label}
                        </span>
                        <span className="mt-1 block text-xl leading-none font-medium tabular-nums @lg/main:text-2xl">
                          {matching.filter(matches).length}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="hidden h-7 w-12 place-items-center rounded-full bg-white text-[11px] @md/main:grid"
                      >
                        {filter === i ? <Check className="size-4" /> : "View"}
                      </span>
                    </button>
                  ))}
                </div>
                <DeliveryOverview
                  slips={visible}
                  years={years}
                  year={year}
                  onYearChange={setYear}
                />
                <PayslipHistory
                  key={JSON.stringify([filter, year, term])}
                  slips={visible}
                  empty={
                    total === 0
                      ? "No payslips have been published yet."
                      : "No matching payslips."
                  }
                />
              </>
            )}
          </QueryState>
        </div>
        <StaffProfile user={user} slips={slips} />
      </div>
    </div>
  );
}
