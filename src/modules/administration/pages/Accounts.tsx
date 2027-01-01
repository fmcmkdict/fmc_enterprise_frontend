import { useEffect, useState, type ReactNode } from "react";
import {
  Eye,
  Hourglass,
  LoaderCircle,
  Send,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { DataTable, Pagination, type Column } from "@/components/shared/DataTable";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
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
} from "@/components/ui/dialog";
import { formatDate, titleCase } from "@/lib/format";
import { DashboardSearchInput } from "@/modules/dashboard/DashboardSearchInput";
import type { ActivationRead, ActivationSummary } from "@/modules/staff/api";
import {
  useActivationSummary,
  usePendingActivations,
  useUserActivationStatus,
} from "@/modules/staff/hooks";
import { useResendActivation } from "../hooks";

const PAGE_SIZE = 10;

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
  const [term, setTerm] = useState("");
  const [{ search, page }, setList] = useState({ search: "", page: 1 });
  const query = usePendingActivations({
    search,
    skip: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const [viewing, setViewing] = useState<ActivationRead | null>(null);
  const resend = useResendActivation();

  useEffect(() => {
    const next = term.trim();
    if (next === search) return;
    const timer = window.setTimeout(
      () => setList({ search: next, page: 1 }),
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
                disabled={!row.email || resend.isPending}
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
    <InsightCard title="Pending activations" icon={Hourglass}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setList({ search: term.trim(), page: 1 });
        }}
      >
        <DashboardSearchInput
          aria-label="Search pending accounts"
          placeholder="Search accounts"
          className="w-56 max-w-full bg-[#f6f6f7] dark:bg-zinc-950"
          maxLength={100}
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
      </form>
      <QueryState
        query={query}
        isEmpty={(data) => data.total === 0}
        empty={search ? "No matching accounts" : "No pending activations"}
      >
        {(data) => (
          <div className="min-w-0 space-y-2">
            <p
              role="status"
              className="text-muted-foreground flex items-center justify-between gap-2 border-b pb-2 font-medium"
            >
              {search ? "Matching accounts" : "Awaiting activation"}
              <span className="text-primary tabular-nums">
                {data.total.toLocaleString("en-NG")}
              </span>
            </p>
            <DataTable
              rows={data.items}
              columns={columns}
              rowKey={(row) => row.user_id}
            />
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={data.total}
              onChange={(next) => setList({ search, page: next })}
            />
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

export default function Accounts() {
  return (
    <>
      <PageHeader title="Accounts" />
      <div className="@container text-xs">
        <div className="grid gap-2 @3xl:grid-cols-[2fr_1fr]">
          <OnboardingInsights />
          <StaffInsights />
        </div>
      </div>
    </>
  );
}
