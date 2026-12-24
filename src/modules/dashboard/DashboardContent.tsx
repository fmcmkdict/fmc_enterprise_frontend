import type { ReactNode } from "react";
import {
  Banknote,
  Building,
  Building2,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  FileText,
  KeyRound,
  ListChecks,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { WorkspaceId } from "@/app/workspaces";
import { errorMessage } from "@/lib/errors";
import { usePermissions, useRoles } from "@/modules/administration/hooks";
import { useDepartments, useUnits } from "@/modules/staff/hooks";
import { Button } from "@/components/ui/button";
import { UserAccessSearch } from "./UserAccessSearch";

type DashboardItem = {
  title: string;
  detail: string;
  status: string;
  tone: "positive" | "warning" | "neutral";
};

type DashboardStat = {
  label: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
  iconColor?: string;
};

type DashboardDefinition = {
  summary: string;
  stats?: DashboardStat[];
  /** Shows the IPPIS lookup with its role controls below the stats. */
  userSearch?: boolean;
  /** Omit both to show no activity list, as the admin workspace does. */
  listTitle?: string;
  items?: DashboardItem[];
};

const dashboards: Record<WorkspaceId, DashboardDefinition> = {
  staff: {
    summary: "Your leave and payslip overview.",
    stats: [
      { label: "Leave balance", value: "18 days", detail: "Annual leave remaining", icon: CalendarDays },
      { label: "Leave requests", value: "1 pending", detail: "Awaiting review", icon: ClipboardCheck },
      { label: "Latest payslip", value: "November 2026", detail: "Published November 28", icon: FileText },
    ],
    listTitle: "My leave and payslip activity",
    items: [
      { title: "Annual leave request", detail: "January 12–16, 2027 · 5 working days", status: "Pending review", tone: "warning" },
      { title: "November 2026 payslip", detail: "Published November 28, 2026", status: "Available", tone: "positive" },
    ],
  },
  department: {
    summary: "A snapshot of requests and work awaiting departmental action.",
    stats: [
      { label: "Pending reviews", value: "8", detail: "Requests in your department", icon: ClipboardCheck },
      { label: "Recommendations", value: "3", detail: "Awaiting your recommendation", icon: CalendarDays },
      { label: "Team members", value: "42", detail: "Across your department", icon: Users },
    ],
    listTitle: "Department leave queue",
    items: [
      { title: "Leave requests to review", detail: "8 applications are awaiting review", status: "Needs review", tone: "warning" },
      { title: "Recommendations due", detail: "3 applications are ready for recommendation", status: "In progress", tone: "neutral" },
    ],
  },
  hr: {
    summary: "A snapshot of staff records and onboarding activity.",
    stats: [
      { label: "Active employees", value: "1,248", detail: "Across the organization", icon: Users },
      { label: "Onboarding records", value: "12", detail: "Awaiting completion", icon: ClipboardCheck },
      { label: "Departments", value: "16", detail: "Organization-wide", icon: Building2 },
    ],
    listTitle: "Staff and onboarding",
    items: [
      { title: "New staff onboarding", detail: "12 staff records need follow-up", status: "In progress", tone: "warning" },
      { title: "Staff directory", detail: "Employee records are available for review", status: "Up to date", tone: "positive" },
    ],
  },
  finance: {
    summary: "A snapshot of payroll batches and publishing activity.",
    stats: [
      { label: "Payroll batches", value: "4", detail: "In the current period", icon: Banknote },
      { label: "Awaiting approval", value: "1", detail: "Ready for review", icon: ClipboardCheck },
      { label: "Published this month", value: "2", detail: "Payroll batches", icon: FileText },
    ],
    listTitle: "Payroll batch activity",
    items: [
      { title: "November 2026 payroll", detail: "Batch is awaiting approval", status: "Pending approval", tone: "warning" },
      { title: "October 2026 payroll", detail: "Payslips are available to staff", status: "Published", tone: "positive" },
    ],
  },
  admin: {
    summary: "A live overview of access control and hospital organization.",
    userSearch: true,
  },
};

const statusStyles = {
  positive: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  warning: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  neutral: "bg-muted text-muted-foreground",
};

function StatCard({
  icon: Icon, label, value, detail, iconColor = "bg-primary/10 text-primary", children,
}: DashboardStat & { children?: ReactNode }) {
  return (
    <Card className="@container/stat gap-1 px-3 py-2.5 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <CardDescription className="text-xs font-medium">{label}</CardDescription>
          <CardTitle className="text-xl tracking-tight tabular-nums">{value}</CardTitle>
        </div>
        <span className={`hidden size-8 shrink-0 items-center justify-center rounded-lg @min-[10rem]/stat:flex ${iconColor}`}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      {detail && <p className="text-muted-foreground text-xs">{detail}</p>}
      {children}
    </Card>
  );
}

type SetupStat = {
  label: string;
  count: number | undefined;
  isPending: boolean;
  error: unknown;
  onRetry: () => void;
  icon: LucideIcon;
  iconColor: string;
};

function SetupStatCard({ stat }: { stat: SetupStat }) {
  const value = stat.isPending && stat.count === undefined ? "…" : String(stat.count ?? "—");
  return (
    <StatCard label={stat.label} value={value} icon={stat.icon} iconColor={stat.iconColor}>
      {stat.error !== null && stat.error !== undefined && (
        <CardContent className="flex flex-wrap items-center justify-between gap-2 border-t px-0 pt-2">
          <p role="alert" className="text-destructive min-w-0 text-xs wrap-anywhere">
            {errorMessage(stat.error)}
          </p>
          <Button variant="outline" size="sm" className="h-7 shrink-0 px-2" onClick={stat.onRetry}>
            Retry
          </Button>
        </CardContent>
      )}
    </StatCard>
  );
}

function SetupStats() {
  const roles = useRoles();
  const permissions = usePermissions();
  const departments = useDepartments();
  const units = useUnits();
  const stats: SetupStat[] = [
    {
      label: "Total Roles",
      count: roles.data?.length,
      isPending: roles.isPending,
      error: roles.error,
      onRetry: () => void roles.refetch(),
      icon: ShieldCheck,
      iconColor: "bg-primary/10 text-primary",
    },
    {
      label: "Total Permissions",
      count: permissions.data?.length,
      isPending: permissions.isPending,
      error: permissions.error,
      onRetry: () => void permissions.refetch(),
      icon: KeyRound,
      iconColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Total departments",
      count: departments.data?.length,
      isPending: departments.isPending,
      error: departments.error,
      onRetry: () => void departments.refetch(),
      icon: Building2,
      iconColor: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    },
    {
      label: "Total units",
      count: units.data?.length,
      isPending: units.isPending,
      error: units.error,
      onRetry: () => void units.refetch(),
      icon: Building,
      iconColor: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    },
  ];

  return (
    <div role="group" aria-label="Setup totals" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map((stat) => <SetupStatCard key={stat.label} stat={stat} />)}
    </div>
  );
}

export function DashboardContent({ workspace }: { workspace: WorkspaceId }) {
  const dashboard = dashboards[workspace];

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm">{dashboard.summary}</p>
      {dashboard.stats ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
        </div>
      ) : <SetupStats />}
      {dashboard.userSearch && <UserAccessSearch />}
      {dashboard.listTitle && dashboard.items && (
        <Card className="gap-0 py-0">
          <CardHeader className="flex items-center gap-3 border-b px-4 py-3 [.border-b]:pb-3">
            <ListChecks aria-hidden="true" className="text-primary size-5" />
            <div>
              <CardTitle className="text-base">{dashboard.listTitle}</CardTitle>
              <CardDescription>Example items for this workspace.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-4">
            <ul className="divide-y">
              {dashboard.items.map((item) => (
                <li key={item.title} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-muted-foreground mt-1 text-xs">{item.detail}</p>
                  </div>
                  <span className={`flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[item.tone]}`}>
                    {item.tone === "positive" ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <Clock3 className="size-3.5" aria-hidden="true" />}
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
