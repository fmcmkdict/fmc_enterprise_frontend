import { ListFilter } from "lucide-react";
import { periodLabel } from "@/lib/format";
import type { Payslip } from "@/modules/payslips/types";

const deliveryGroups = [
  { label: "Sent", color: "#f6cb58" },
  { label: "Pending", color: "#a9c8e1" },
  { label: "Failed", color: "#eda980" },
  { label: "Other", color: "#cdb1dc" },
];

function groupIndex(status: string | null) {
  switch (status) {
    case "SENT": return 0;
    case "PENDING":
    case "QUEUED": return 1;
    case "FAILED": return 2;
    default: return 3;
  }
}

function DeliveryFlow({ slips }: { slips: Payslip[] }) {
  const groups = deliveryGroups.map((group, i) => ({
    ...group,
    count: slips.filter((p) => groupIndex(p.email_status) === i).length,
  }));
  const total = slips.length;
  return (
    <figure aria-label="Payslip email status" className="grid grid-cols-[auto_1fr_auto] items-center gap-3 @sm/main:grid-cols-[auto_1fr_auto_30%]">
      <figcaption>
        <span className="text-muted-foreground text-[11px]">Payslips</span>
        <span className="block text-base font-medium">{total}</span>
      </figcaption>
      <svg aria-hidden="true" className="h-44 w-full border-x" viewBox="0 0 240 176" preserveAspectRatio="none">
        {groups.map(({ label, count, color }, i) => {
          const start = 70 + i * 12;
          const end = 22 + i * 44;
          return (
            <path
              key={label}
              d={`M0 ${start} C125 ${start} 120 ${end} 240 ${end}`}
              stroke={color}
              strokeWidth={count ? 3 + 16 * count / total : 1.5}
              strokeDasharray={count ? undefined : "4 4"}
              fill="none"
            />
          );
        })}
      </svg>
      <dl>
        {groups.map(({ label, count }) => (
          <div key={label} className="flex h-11 flex-col justify-center">
            <dt className="text-muted-foreground text-[11px]">{label}</dt>
            <dd className="font-medium">{count}</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="hidden @sm/main:block">
        {groups.map(({ label, color, count }) => (
          <div key={label} className="grid h-11 grid-cols-10 place-items-center py-1">
            {Array.from({ length: 30 }, (_, i) => (
              <span
                key={i}
                className="size-1.5 rounded-full"
                style={{ backgroundColor: color, opacity: i < Math.round(30 * count / Math.max(total, 1)) ? 1 : 0.22 }}
              />
            ))}
          </div>
        ))}
      </div>
    </figure>
  );
}

type OverviewProps = {
  slips: Payslip[];
  years: number[];
  year: string;
  onYearChange: (year: string) => void;
};

export function DeliveryOverview({ slips, years, year, onYearChange }: OverviewProps) {
  const periods = slips.filter((p) => p.payroll_year && p.payroll_month).sort((a, b) =>
    a.payroll_year! - b.payroll_year! || a.payroll_month! - b.payroll_month!,
  );
  const first = periods[0];
  const last = periods[periods.length - 1];
  const sent = slips.filter((p) => p.email_status === "SENT").length;
  return (
    <section className="bg-card rounded-2xl p-4 @lg/main:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium tracking-tight">Email delivery</h2>
        <label className="flex items-center gap-2">
          <ListFilter className="size-4" aria-hidden="true" />
          <select aria-label="Payroll year" className="bg-card cursor-pointer border-l pl-2" value={year} onChange={(e) => onYearChange(e.target.value)}>
            <option value="">All years</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
      </div>
      <div className="my-4 flex items-center justify-between gap-3">
        {first && <span>{periodLabel(first.payroll_year, first.payroll_month)}</span>}
        <span className="flex-1 border-t" />
        {slips.length ? (
          <span className="text-center text-base font-medium text-emerald-700 dark:text-emerald-300">
            {Math.round(100 * sent / slips.length)}% sent
          </span>
        ) : (
          <span className="text-muted-foreground">No delivery activity</span>
        )}
        <span className="flex-1 border-t" />
        {last && first !== last && <span className="text-right">{periodLabel(last.payroll_year, last.payroll_month)}</span>}
      </div>
      <DeliveryFlow slips={slips} />
    </section>
  );
}
