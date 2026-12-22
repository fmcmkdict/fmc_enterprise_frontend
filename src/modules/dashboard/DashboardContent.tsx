import {
  Banknote,
  Building,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  KeyRound,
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

type DashboardItem = {
  title: string;
  detail: string;
  status: string;
  tone: "positive" | "warning" | "neutral";
};

type DashboardStat = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
};

type DashboardDefinition = {
  summary: string;
  stats?: DashboardStat[];
  listTitle: string;
  items: DashboardItem[];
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
    listTitle: "Organization setup",
    items: [
      { title: "Access control", detail: "Review roles and their assigned permissions", status: "Configured", tone: "positive" },
      { title: "Organization structure", detail: "Departments and units are set up", status: "Configured", tone: "positive" },
    ],
  },
};

const statusStyles = {
  positive: "bg-emerald-500/10 text-emerald-700",
  warning: "bg-amber-500/10 text-amber-700",
  neutral: "bg-muted text-muted-foreground",
};

function StatCard({ stat }: { stat: DashboardStat }) {
  const Icon = stat.icon;
  return (
    <Card className="gap-4 py-5">
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-0">
        <div className="space-y-2">
          <CardDescription>{stat.label}</CardDescription>
          <CardTitle className="text-2xl">{stat.value}</CardTitle>
        </div>
        <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-xs">{stat.detail}</p>
      </CardContent>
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
  surface: string;
  iconColor: string;
};

function SetupStatCard({ stat }: { stat: SetupStat }) {
  const Icon = stat.icon;
  return (
    <Card className={`gap-2 py-3 ${stat.surface}`}>
      <CardHeader className="flex flex-col items-start gap-2 px-4 pb-0">
        <Icon className={`size-4 ${stat.iconColor}`} aria-hidden="true" />
        <CardTitle className="text-2xl">
          {stat.isPending && stat.count === undefined ? "…" : stat.count ?? "—"}
        </CardTitle>
        <CardDescription className="text-xs">{stat.label}</CardDescription>
      </CardHeader>
      {stat.error !== null && stat.error !== undefined && (
        <CardContent className="flex items-start justify-between gap-2 px-4">
          <p role="alert" className="text-destructive min-w-0 text-xs">
            {errorMessage(stat.error)}
          </p>
          <Button variant="outline" size="sm" className="h-7 shrink-0 px-2" onClick={stat.onRetry}>
            Retry
          </Button>
        </CardContent>
      )}
    </Card>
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
      surface: "bg-blue-50 dark:bg-blue-950/30",
      iconColor: "text-blue-700 dark:text-blue-300",
    },
    {
      label: "Total Permissions",
      count: permissions.data?.length,
      isPending: permissions.isPending,
      error: permissions.error,
      onRetry: () => void permissions.refetch(),
      icon: KeyRound,
      surface: "bg-emerald-50 dark:bg-emerald-950/30",
      iconColor: "text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Total departments",
      count: departments.data?.length,
      isPending: departments.isPending,
      error: departments.error,
      onRetry: () => void departments.refetch(),
      icon: Building2,
      surface: "bg-amber-50 dark:bg-amber-950/30",
      iconColor: "text-amber-700 dark:text-amber-300",
    },
    {
      label: "Total units",
      count: units.data?.length,
      isPending: units.isPending,
      error: units.error,
      onRetry: () => void units.refetch(),
      icon: Building,
      surface: "bg-violet-50 dark:bg-violet-950/30",
      iconColor: "text-violet-700 dark:text-violet-300",
    },
  ];

  return (
    <div role="group" aria-label="Setup totals" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => <SetupStatCard key={stat.label} stat={stat} />)}
    </div>
  );
}

export function DashboardContent({ workspace }: { workspace: WorkspaceId }) {
  const dashboard = dashboards[workspace];

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">{dashboard.summary}</p>
      {dashboard.stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dashboard.stats.map((stat) => <StatCard key={stat.label} stat={stat} />)}
        </div>
      ) : <SetupStats />}
      <Card>
        <CardHeader>
          <CardTitle>{dashboard.listTitle}</CardTitle>
          <CardDescription>Example items for this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {dashboard.items.map((item) => (
              <li key={item.title} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-muted-foreground mt-1 text-xs">{item.detail}</p>
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[item.tone]}`}>
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
