import type { LucideIcon } from "lucide-react";
import { CalendarDays, Files } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePayslipStats } from "./payslipStats";

const TONES = {
  emerald: { icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", bar: "from-emerald-500/20 to-teal-400/20" },
  violet: { icon: "bg-violet-500/10 text-violet-600 dark:text-violet-400", bar: "from-violet-500/20 to-fuchsia-400/20" },
} as const;

function StatCard({ label, value, hint, icon: Icon, tone, loading }: {
  label: string;
  value?: number;
  hint?: string;
  icon: LucideIcon;
  tone: keyof typeof TONES;
  loading: boolean;
}) {
  const colors = TONES[tone];
  return (
    <div className="bg-card group relative flex items-center justify-between gap-4 overflow-hidden rounded-xl border px-5 py-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <span className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${colors.bar}`} />
      <div className="space-y-0.5">
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        {loading ? (
          <Skeleton className="h-7 w-14" />
        ) : (
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value ?? "—"}</p>
        )}
        {loading ? <Skeleton className="h-3 w-24" /> : <p className="text-muted-foreground text-[11px]">{hint}</p>}
      </div>
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-110 ${colors.icon}`}>
        <Icon className="size-5" />
      </div>
    </div>
  );
}

export function PayslipStatCards() {
  const { data, isLoading } = usePayslipStats();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatCard label="Total available payslips" value={data?.total_available} hint="All published payslips" icon={Files} tone="emerald" loading={isLoading} />
      <StatCard label={`Payslips in ${data?.year ?? new Date().getFullYear()}`} value={data?.total_this_year} hint="Published this year" icon={CalendarDays} tone="violet" loading={isLoading} />
    </div>
  );
}
