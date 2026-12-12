import { NativeSelect } from "@/components/shared/Field";
import { monthName } from "@/lib/format";
import { YEARS } from "./years";

export function PeriodFilter({
  year,
  month,
  onChange,
}: {
  year?: number;
  month?: number;
  onChange: (next: { year?: number; month?: number }) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <NativeSelect aria-label="Year" value={year ?? ""} onChange={(e) => onChange({ year: Number(e.target.value) || undefined, month })}>
        <option value="">All years</option>
        {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
      </NativeSelect>
      <NativeSelect aria-label="Month" value={month ?? ""} onChange={(e) => onChange({ year, month: Number(e.target.value) || undefined })}>
        <option value="">All months</option>
        {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i + 1)}</option>)}
      </NativeSelect>
    </div>
  );
}
