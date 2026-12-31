import { useState, type FormEvent, type ReactNode } from "react";
import {
  Building2,
  ChartBar,
  ClipboardCheck,
  Eye,
  Hourglass,
  IdCard,
  KeyRound,
  LoaderCircle,
  Search,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { workspaces } from "@/app/workspaces";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingState, QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage, errorStatus } from "@/lib/errors";
import { formatDate, fullName, titleCase } from "@/lib/format";
import { useUserSearch } from "@/modules/administration/hooks";
import {
  bulkUpload,
  type ActivationRead,
  type ActivationSummary,
  type RegisteredStaff,
} from "@/modules/staff/api";
import {
  useActivationSummary,
  usePendingActivations,
  useRefreshStaff,
  useUserActivationStatus,
} from "@/modules/staff/hooks";
import {
  RegisterStaffDialog,
  TemporaryPasswordNotice,
} from "@/modules/staff/RegisterStaffDialog";

const departments = [
  { name: "Nursing Services", count: 312 },
  { name: "Internal Medicine", count: 142 },
  { name: "Surgery", count: 118 },
  { name: "Paediatrics", count: 94 },
  { name: "Obstetrics & Gynaecology", count: 84 },
  { name: "Pharmacy", count: 76 },
  { name: "Medical Laboratory", count: 68 },
  { name: "Emergency Medicine", count: 62 },
  { name: "Administration", count: 55 },
  { name: "Radiology", count: 49 },
  { name: "Health Records", count: 45 },
  { name: "Family Medicine", count: 39 },
  { name: "Finance & Accounts", count: 34 },
  { name: "Physiotherapy", count: 30 },
  { name: "Dental Services", count: 24 },
  { name: "Dietetics", count: 16 },
];

const totalStaff = departments.reduce(
  (total, department) => total + department.count,
  0,
);
const largestCount = Math.max(...departments.map(({ count }) => count));
const pendingOnboarding = 12;

const metrics = [
  {
    label: "Active staff",
    value: totalStaff.toLocaleString("en-NG"),
    icon: Users,
    color: "bg-sky-100/70 text-sky-900 dark:bg-sky-400/10 dark:text-sky-200",
  },
  {
    label: "Departments",
    value: departments.length,
    icon: Building2,
    color:
      "bg-teal-100/60 text-teal-900 dark:bg-teal-400/10 dark:text-teal-200",
  },
  {
    label: "Inactive Staff",
    value: pendingOnboarding,
    icon: ClipboardCheck,
    color:
      "bg-violet-100/70 text-violet-900 dark:bg-violet-400/10 dark:text-violet-200",
  },
];

function StaffDistribution() {
  const [sort, setSort] = useState("count");
  const sorted = [...departments].sort((a, b) =>
    sort === "count" ? b.count - a.count : a.name.localeCompare(b.name),
  );

  return (
    <Card className="gap-0 py-0">
      <figure aria-labelledby="staff-distribution">
        <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
          <h2
            id="staff-distribution"
            className="flex items-center gap-2 text-base font-medium tracking-tight"
          >
            <ChartBar className="text-primary size-4" aria-hidden="true" />
            Staff by department
          </h2>
          <select
            aria-label="Sort departments"
            className="bg-card focus-visible:ring-primary h-8 rounded-md border px-2 text-xs font-medium focus-visible:ring-2"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="count">Largest first</option>
            <option value="name">Name A–Z</option>
          </select>
        </figcaption>
        <ol className="gap-8 px-4 py-2 tabular-nums @3xl:columns-2">
          {sorted.map(({ name, count }) => (
            <li
              key={name}
              className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_2rem_3rem] items-center gap-x-2 gap-y-1 py-1.5 @sm:grid-cols-[9.5rem_1fr_2rem_3rem]"
            >
              <span className="font-medium">{name}</span>
              <span
                aria-hidden="true"
                className="bg-primary col-span-full row-start-2 h-2 rounded-r-sm @sm:col-span-1 @sm:col-start-2 @sm:row-start-1"
                style={{ width: `${(count / largestCount) * 100}%` }}
              />
              <span className="text-right font-semibold">
                {count}
                <span className="sr-only"> staff</span>
              </span>
              <span className="text-muted-foreground text-right">
                {((count / totalStaff) * 100).toFixed(1)}%
              </span>
            </li>
          ))}
        </ol>
      </figure>
    </Card>
  );
}

function InsightCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Card className="min-h-40 min-w-0 gap-3 p-4 @3xl:min-h-72">
      <h2 className="flex items-center gap-2 text-base font-medium tracking-tight">
        <Icon className="text-primary size-4" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </Card>
  );
}

/** Full activation record for one account, fetched on demand by the View action. */
function ActivationStatusDialog({
  userId,
  username,
  onClose,
}: {
  userId: number | null;
  username: string;
  onClose: () => void;
}) {
  const query = useUserActivationStatus(userId);

  return (
    <Dialog open={userId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">
            Activation status: {username}
          </DialogTitle>
          <DialogDescription>
            The account's current onboarding state.
          </DialogDescription>
        </DialogHeader>
        <QueryState query={query}>
          {(account) => (
            <dl className="grid gap-x-4 gap-y-2 text-sm @sm:grid-cols-2">
              {(
                [
                  ["Username", account.username],
                  ["Email", account.email ?? "—"],
                  ["Status", <StatusBadge status={account.activation_status} />],
                  ["Method", titleCase(account.activation_method)],
                  ["Account active", account.is_active ? "Yes" : "No"],
                  ["Valid link", account.has_valid_token ? "Yes" : "No"],
                  ["Must change password", account.must_change_password ? "Yes" : "No"],
                  ["Onboarding batch", account.batch_id ?? "—"],
                  ["Issued", formatDate(account.activation_issued_at)],
                  ["Sent", formatDate(account.activation_sent_at)],
                  ["Expires", formatDate(account.activation_expires_at)],
                  ["Activated", formatDate(account.activated_at)],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="min-w-0 space-y-0.5 wrap-anywhere">
                  <dt className="text-muted-foreground text-xs">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}

function OnboardingInsights() {
  const query = usePendingActivations();
  const [viewing, setViewing] = useState<ActivationRead | null>(null);

  const columns: Column<ActivationRead>[] = [
    {
      header: "Username",
      cell: (row) => <span className="font-medium">{row.username}</span>,
    },
    { header: "Email", cell: (row) => row.email ?? "—" },
    {
      header: "Status",
      cell: (row) => <StatusBadge status={row.activation_status} />,
    },
    {
      header: "Action",
      className: "text-right",
      cell: (row) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs has-[>svg]:px-2"
          onClick={() => setViewing(row)}
        >
          <Eye className="size-3.5" /> View
        </Button>
      ),
    },
  ];

  return (
    <InsightCard title="Pending activations" icon={Hourglass}>
      <QueryState
        query={query}
        isEmpty={(page) => page.items.length === 0}
        empty="No pending activations"
      >
        {(page) => (
          <div className="min-w-0 space-y-2">
            <p className="text-muted-foreground flex items-center justify-between gap-2 border-b pb-2 font-medium">
              Awaiting activation
              <span className="text-primary tabular-nums">
                {page.total.toLocaleString("en-NG")}
              </span>
            </p>
            <div className="max-h-64 overflow-y-auto">
              <DataTable
                rows={page.items}
                columns={columns}
                rowKey={(row) => row.user_id}
              />
            </div>
            {page.total > page.items.length && (
              <p className="text-muted-foreground">
                Showing the first {page.items.length.toLocaleString("en-NG")}.
              </p>
            )}
          </div>
        )}
      </QueryState>
      <ActivationStatusDialog
        userId={viewing?.user_id ?? null}
        username={viewing?.username ?? ""}
        onClose={() => setViewing(null)}
      />
    </InsightCard>
  );
}

const tones = {
  good: "bg-emerald-100/70 text-emerald-900 dark:bg-emerald-400/10 dark:text-emerald-200",
  warn: "bg-amber-100/70 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200",
  bad: "bg-rose-100/70 text-rose-900 dark:bg-rose-400/10 dark:text-rose-200",
  muted: "bg-muted text-muted-foreground",
} as const;

/** The eight activation states, which together account for every staff record. */
const activationRows = (summary: ActivationSummary) =>
  [
    { label: "Activated", value: summary.activated, tone: "good" },
    { label: "Setup complete", value: summary.setup_complete, tone: "good" },
    { label: "Invitation pending", value: summary.pending, tone: "warn" },
    {
      label: "Password change required",
      value: summary.password_change_required,
      tone: "warn",
    },
    { label: "Invitation expired", value: summary.expired, tone: "bad" },
    { label: "Password expired", value: summary.password_expired, tone: "bad" },
    {
      label: "Activation not required",
      value: summary.not_required,
      tone: "muted",
    },
    { label: "Unknown", value: summary.unknown, tone: "muted" },
  ] as const;

function StaffInsights() {
  const query = useActivationSummary();

  return (
    <InsightCard title="Account activation metrics" icon={UserCheck}>
      <QueryState query={query}>
        {(summary) => (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <p className="text-muted-foreground">
                <span className="text-foreground text-xl font-medium tabular-nums">
                  {summary.total_accounts.toLocaleString("en-NG")}
                </span>{" "}
                accounts
              </p>
              {summary.activation_rate !== null && (
                <Badge className={tones.good}>
                  <span className="tabular-nums">
                    {summary.activation_rate}%
                  </span>{" "}
                  activated
                </Badge>
              )}
            </div>

            <dl className="divide-y overflow-y-auto">
              {activationRows(summary).map(({ label, value, tone }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 py-1.5"
                >
                  <dt className="min-w-0 wrap-anywhere">{label}</dt>
                  <dd>
                    <Badge className={`tabular-nums ${tones[tone]}`}>
                      {value.toLocaleString("en-NG")}
                    </Badge>
                  </dd>
                </div>
              ))}
            </dl>

            <p className="text-muted-foreground mt-auto border-t pt-2 wrap-anywhere">
              {summary.email_activation_required.toLocaleString("en-NG")} need
              email activation ·{" "}
              {summary.valid_outstanding_tokens.toLocaleString("en-NG")} usable
              invitation link
              {summary.valid_outstanding_tokens === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </QueryState>
    </InsightCard>
  );
}

function BulkOnboardingDialog() {
  const refresh = useRefreshStaff();

  return (
    <FormDialog
      trigger={
        <Button size="sm" className="h-7 gap-1 text-xs has-[>svg]:px-2">
          <Upload className="size-3.5" /> Bulk Onboarding
        </Button>
      }
      title="Upload staff file"
      description="Create staff accounts from a CSV or Excel file."
      submitLabel="Upload"
      successMessage="Upload received. Processing in the background."
      onSubmit={async (form) => {
        await bulkUpload(form);
        await refresh();
      }}
    >
      <Field label="CSV or Excel file" hint="Up to 15 MB.">
        {(id) => (
          <Input
            id={id}
            name="file"
            type="file"
            accept=".csv,.xlsx,.xls"
            required
          />
        )}
      </Field>
    </FormDialog>
  );
}

function ResetPasswordDialog() {
  const [term, setTerm] = useState("");
  const [ippis, setIppis] = useState("");
  const query = useUserSearch(ippis);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = term.trim();
    if (!next) return;
    if (next === ippis) void query.refetch();
    else setIppis(next);
  };

  const notFound = errorStatus(query.error) === 404;

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) return;
        setTerm("");
        setIppis("");
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs has-[>svg]:px-2"
        >
          <KeyRound className="size-3.5" /> Reset Password
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Reset user password</DialogTitle>
          <DialogDescription>
            Find the staff member by IPPIS number to reset their password.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-[1_1_10rem]">
            <Field label="IPPIS number">
              {(id) => (
                <div className="relative">
                  <IdCard
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    id={id}
                    name="ippis_number"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 317752"
                    className="pl-10 tabular-nums"
                    value={term}
                    onChange={(event) => setTerm(event.target.value)}
                  />
                </div>
              )}
            </Field>
          </div>
          <Button type="submit" disabled={!term.trim() || query.isFetching}>
            {query.isFetching ? (
              <LoaderCircle className="motion-safe:animate-spin" />
            ) : (
              <Search />
            )}
            {query.isFetching ? "Searching..." : "Search"}
          </Button>
        </form>

        {(query.isFetching || query.error || query.data) && (
          <div className="border-t pt-3 text-sm">
            {query.isFetching && query.data === undefined && <LoadingState />}
            {!query.isFetching && notFound && (
              <p role="status" className="text-muted-foreground wrap-anywhere">
                No user holds IPPIS number{" "}
                <span className="font-medium">{ippis}</span>.
              </p>
            )}
            {!query.isFetching && query.error !== null && !notFound && (
              <p role="alert" className="text-destructive wrap-anywhere">
                {errorMessage(query.error)}
              </p>
            )}
            {query.data && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-medium">{fullName(query.data)}</p>
                  <p className="text-muted-foreground">
                    @{query.data.username}
                  </p>
                </div>
                <Button variant="link" className="px-0">
                  Reset password
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function HrDashboardHeader() {
  const [temporary, setTemporary] = useState<RegisteredStaff | null>(null);

  return (
    <header className="space-y-4 [&_h1]:text-base [&_p]:text-xs">
      <PageHeader
        title={workspaces.hr.label}
        description="Staff and department figures use sample data. Onboarding Insights shows pending account activations."
        actions={
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <RegisterStaffDialog
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 text-xs has-[>svg]:px-2"
                >
                  <UserPlus className="size-3.5" /> Register User
                </Button>
              }
              onTemporaryPassword={setTemporary}
            />
            <ResetPasswordDialog />
            <BulkOnboardingDialog />
          </div>
        }
      />
      {temporary && (
        <TemporaryPasswordNotice
          user={temporary}
          onDismiss={() => setTemporary(null)}
        />
      )}
    </header>
  );
}

export function HrDashboard() {
  return (
    <div className="@container space-y-3 text-xs">
      <dl className="grid grid-cols-3 gap-2">
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className={`flex min-w-0 flex-col justify-between gap-0.5 rounded-lg px-1 py-3 text-center ${color}`}
          >
            <dt className="flex flex-col items-center gap-1.5 text-[0.6875rem] font-medium wrap-anywhere">
              <Icon className="size-5 opacity-80" aria-hidden="true" />
              {label}
            </dt>
            <dd className="text-xl font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <StaffDistribution />

      <div className="grid gap-2 @3xl:grid-cols-[2fr_1fr]">
        <OnboardingInsights />
        <StaffInsights />
      </div>
    </div>
  );
}
