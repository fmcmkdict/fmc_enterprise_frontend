import { useEffect, useState, type ReactNode } from "react";
import {
  Eye,
  Hourglass,
  LoaderCircle,
  MailWarning,
  Send,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  DataTable,
  Pagination,
  type Column,
} from "@/components/shared/DataTable";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, titleCase } from "@/lib/format";
import { DashboardSearchInput } from "@/modules/dashboard/DashboardSearchInput";
import {
  ACTIVATION_STATUSES,
  type ActivationRead,
  type ActivationStatus,
  type ActivationSummary,
} from "@/modules/staff/api";
import {
  useActivations,
  useActivationSummary,
  useUserActivationStatus,
} from "@/modules/staff/hooks";
import { useResendActivation } from "../hooks";

const PAGE_SIZE = 5;

type StatusFilter = ActivationStatus | "ALL";

const surface = "min-w-0 rounded-2xl border-0 shadow-none";

function InsightCard({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className={`${surface} gap-4 p-4 md:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-medium tracking-tight">
          <Icon className="text-primary size-4" aria-hidden="true" />
          {title}
        </h2>
        {action}
      </div>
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
                  [
                    "Status",
                    <StatusBadge status={account.activation_status} />,
                  ],
                  ["Method", titleCase(account.activation_method)],
                  ["Account active", account.is_active ? "Yes" : "No"],
                  ["Valid link", account.has_valid_token ? "Yes" : "No"],
                  [
                    "Must change password",
                    account.must_change_password ? "Yes" : "No",
                  ],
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
  const [term, setTerm] = useState("");
  const [{ search, status, page }, setList] = useState<{
    search: string;
    status: StatusFilter;
    page: number;
  }>({ search: "", status: "PENDING", page: 1 });
  const query = useActivations({
    search,
    status: status === "ALL" ? undefined : status,
    skip: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const [viewing, setViewing] = useState<ActivationRead | null>(null);
  const resend = useResendActivation();

  useEffect(() => {
    const next = term.trim();
    if (next === search) return;
    const timer = window.setTimeout(
      () => setList((list) => ({ ...list, search: next, page: 1 })),
      next ? 300 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [term, search]);

  // Accounts leave this list as they activate, which can empty the last page.
  const total = query.data?.total;
  useEffect(() => {
    if (total === undefined || query.isPlaceholderData) return;
    const last = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > last) setList((list) => ({ ...list, page: last }));
  }, [total, page, query.isPlaceholderData]);

  const columns: Column<ActivationRead>[] = [
    {
      header: "Account",
      cell: (row) => (
        <div className="flex items-center gap-3 py-1">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-semibold text-violet-800 uppercase dark:bg-violet-400/15 dark:text-violet-200"
          >
            {row.username.slice(0, 2)}
          </span>
          <div className="min-w-0">
            <p className="font-medium">{row.username}</p>
            <p className="text-muted-foreground">{row.email ?? "—"}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (row) => <StatusBadge status={row.activation_status} />,
    },
    {
      header: "Action",
      className: "text-right",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs has-[>svg]:px-2"
            onClick={() => setViewing(row)}
          >
            <Eye className="size-3.5" /> View
          </Button>
          <FormDialog
            trigger={
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs has-[>svg]:px-2"
                aria-label={`Resend activation to ${row.username}`}
                // The API only re-sends links for unactivated email invitations.
                disabled={
                  !row.email ||
                  !["PENDING", "EXPIRED"].includes(row.activation_status) ||
                  resend.isPending
                }
              >
                {resend.isPending && resend.variables === row.user_id ? (
                  <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                Resend
              </Button>
            }
            title="Resend activation email?"
            description={`A new activation link will be emailed to ${row.email}. Any earlier link for ${row.username} will stop working.`}
            submitLabel="Resend email"
            successMessage={`Activation email queued for ${row.username}.`}
            onSubmit={() => resend.mutateAsync(row.user_id)}
          />
        </div>
      ),
    },
  ];

  return (
    <InsightCard
      title="Account activations"
      icon={Hourglass}
      action={
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Select
            value={status}
            onValueChange={(next) =>
              setList((list) => ({
                ...list,
                status: next as StatusFilter,
                page: 1,
              }))
            }
          >
            <SelectTrigger
              size="sm"
              aria-label="Filter by status"
              className="rounded-full border-0 bg-[#f6f6f7] text-xs shadow-none dark:bg-zinc-950"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                All statuses
              </SelectItem>
              {ACTIVATION_STATUSES.map((value) => (
                <SelectItem key={value} value={value} className="text-xs">
                  {titleCase(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <form
            role="search"
            className="max-w-full"
            onSubmit={(event) => {
              event.preventDefault();
              setList((list) => ({ ...list, search: term.trim(), page: 1 }));
            }}
          >
            <DashboardSearchInput
              aria-label="Search accounts"
              placeholder="Search accounts"
              className="w-56 max-w-full bg-[#f6f6f7] dark:bg-zinc-950"
              maxLength={100}
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </form>
        </div>
      }
    >
      <QueryState
        query={query}
        isEmpty={(data) => data.total === 0}
        empty={
          search
            ? "No matching accounts"
            : status === "PENDING"
              ? "No pending activations"
              : "No accounts to show"
        }
      >
        {(data) => (
          <div
            className={`min-w-0 space-y-3 transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}
          >
            <div className="[&>div]:rounded-none [&>div]:border-0 [&_th]:text-muted-foreground [&_th]:text-[10px] [&_th]:tracking-wider [&_th]:uppercase">
              <DataTable
                rows={data.items}
                columns={columns}
                rowKey={(row) => row.user_id}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-muted-foreground">
                {data.total.toLocaleString("en-NG")}{" "}
                {search
                  ? "matching"
                  : status === "PENDING"
                    ? "awaiting activation"
                    : data.total === 1
                      ? "account"
                      : "accounts"}
              </p>
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={data.total}
                onChange={(next) => setList({ search, status, page: next })}
              />
            </div>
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

/** Status colours, always shown beside a text label. */
const tones = {
  good: { label: "Completed", color: "bg-emerald-500" },
  warn: { label: "In progress", color: "bg-amber-400" },
  bad: { label: "Expired", color: "bg-rose-500" },
  muted: { label: "Other", color: "bg-slate-300 dark:bg-slate-600" },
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

const stats = [
  {
    label: "Total accounts",
    key: "total_accounts",
    icon: Users,
    color: "bg-violet-500",
  },
  {
    label: "Pending invitations",
    key: "pending",
    icon: Hourglass,
    color: "bg-teal-500",
  },
  {
    label: "Expired invitations",
    key: "expired",
    icon: MailWarning,
    color: "bg-rose-400",
  },
] as const;

function SummaryTiles() {
  const { data } = useActivationSummary();

  return (
    <dl className="grid gap-3 @xl:grid-cols-3">
      {stats.map(({ label, key, icon: Icon, color }) => (
        <Card
          key={key}
          className={`${surface} gap-2 p-4 transition-transform motion-safe:hover:-translate-y-0.5`}
        >
          <dt className="text-muted-foreground flex items-center gap-2.5">
            <span
              className={`${color} flex size-8 shrink-0 items-center justify-center rounded-full text-white`}
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
            {label}
          </dt>
          <dd className="pl-10.5 text-2xl font-semibold tracking-tight tabular-nums">
            {data ? data[key].toLocaleString("en-NG") : "—"}
          </dd>
        </Card>
      ))}
    </dl>
  );
}

function StaffInsights() {
  const query = useActivationSummary();

  return (
    <InsightCard title="Account activation metrics" icon={UserCheck}>
      <QueryState query={query}>
        {(summary) => {
          const rows = activationRows(summary);
          const groups = Object.entries(tones).map(([tone, style]) => ({
            ...style,
            value: rows
              .filter((row) => row.tone === tone)
              .reduce((sum, row) => sum + row.value, 0),
          }));

          return (
            <div className="space-y-4">
              {summary.activation_rate !== null && (
                <p className="flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight">
                    {summary.activation_rate}%
                  </span>
                  <span className="text-muted-foreground">activated</span>
                </p>
              )}

              <div className="space-y-2">
                <div
                  aria-hidden="true"
                  className="flex h-3 gap-0.5 overflow-hidden rounded-full"
                >
                  {groups.map(({ label, color, value }) =>
                    value > 0 ? (
                      <span
                        key={label}
                        title={`${label}: ${value.toLocaleString("en-NG")}`}
                        className={`${color} transition-[flex-grow] duration-500`}
                        style={{ flexGrow: value, flexBasis: 0 }}
                      />
                    ) : null,
                  )}
                </div>
                <ul className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                  {groups.map(({ label, color }) => (
                    <li key={label} className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`${color} size-2 rounded-full`}
                      />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="divide-y border-t">
                {rows.map(({ label, value, tone }) => (
                  <div key={label} className="flex items-center gap-2 py-2">
                    <span
                      aria-hidden="true"
                      className={`${tones[tone].color} size-2 shrink-0 rounded-full`}
                    />
                    <dt className="min-w-0 flex-1 wrap-anywhere">{label}</dt>
                    <dd className="font-semibold tabular-nums">
                      {value.toLocaleString("en-NG")}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="text-muted-foreground rounded-xl bg-[#f6f6f7] px-3 py-2.5 wrap-anywhere dark:bg-zinc-950">
                {summary.email_activation_required.toLocaleString("en-NG")} need
                email activation ·{" "}
                {summary.valid_outstanding_tokens.toLocaleString("en-NG")}{" "}
                usable invitation link
                {summary.valid_outstanding_tokens === 1 ? "" : "s"}
              </p>
            </div>
          );
        }}
      </QueryState>
    </InsightCard>
  );
}

export default function Accounts() {
  return (
    <div className="@container -m-4 flex-1 space-y-4 bg-[#f6f6f7] p-4 text-xs md:-m-6 md:p-6 dark:bg-zinc-950">
      <PageHeader
        title="Accounts"
        description="Onboarding and activation status for staff accounts."
      />
      <SummaryTiles />
      <div className="grid items-start gap-3 @3xl:grid-cols-[2fr_1fr]">
        <OnboardingInsights />
        <StaffInsights />
      </div>
    </div>
  );
}
