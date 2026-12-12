import { useState } from "react";
import { Upload } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { DataTable, Pagination } from "@/components/shared/DataTable";
import { Field, NativeSelect } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, monthName, periodLabel, titleCase } from "@/lib/format";
import { uploadBatch } from "../api";
import { useBatches, useRefreshPayslips } from "../hooks";
import { PeriodFilter } from "../PeriodFilter";
import { BATCH_STATUSES } from "../types";
import { YEARS } from "../years";

function UploadDialog() {
  const [percent, setPercent] = useState<number | null>(null);
  const navigate = useNavigate();
  const refresh = useRefreshPayslips();
  return (
    <FormDialog
      trigger={<Button><Upload /> Upload payroll</Button>}
      title="Upload consolidated payroll"
      description="One PDF for the month. The server splits it by IPPIS number in the background."
      submitLabel="Upload"
      onOpen={() => setPercent(null)}
      onSubmit={async (form) => {
        const batch = await uploadBatch(form, setPercent);
        await refresh();
        navigate(`/payslips/batches/${batch.id}`);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Month">
          {(id) => (
            <NativeSelect id={id} name="payroll_month" defaultValue={new Date().getMonth() + 1}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i + 1)}</option>)}
            </NativeSelect>
          )}
        </Field>
        <Field label="Year">
          {(id) => <NativeSelect id={id} name="payroll_year">{YEARS.map((y) => <option key={y}>{y}</option>)}</NativeSelect>}
        </Field>
      </div>
      <Field label="Description (optional)">{(id) => <Input id={id} name="description" />}</Field>
      <Field label="Payroll PDF" hint="Up to 50 MB.">
        {(id) => <Input id={id} name="file" type="file" accept="application/pdf" required />}
      </Field>
      {percent !== null && <progress className="w-full" max={100} value={percent} aria-label="Upload progress" />}
    </FormDialog>
  );
}

export default function Batches() {
  const [filters, setFilters] = useState<{ year?: number; month?: number; status?: string; page: number }>({ page: 1 });
  const query = useBatches({ ...filters, page_size: 20 });
  return (
    <>
      <PageHeader
        title="Payroll Batches"
        description="Upload, review, approve and publish monthly payroll."
        actions={<Can access={rules.payroll.upload}><UploadDialog /></Can>}
      />
      <div className="flex flex-wrap gap-2">
        <PeriodFilter year={filters.year} month={filters.month} onChange={(p) => setFilters({ ...filters, ...p, page: 1 })} />
        <NativeSelect aria-label="Status" value={filters.status ?? ""} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
          <option value="">All statuses</option>
          {BATCH_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </NativeSelect>
      </div>
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No payroll batches">
        {(data) => (
          <>
            <DataTable
              rows={data.items}
              rowKey={(b) => b.id}
              columns={[
                { header: "Period", cell: (b) => <Link className="font-medium hover:underline" to={`/payslips/batches/${b.id}`}>{periodLabel(b.payroll_year, b.payroll_month)}</Link> },
                { header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
                { header: "Pages", cell: (b) => b.page_count },
                { header: "Matched", cell: (b) => b.staff_matched },
                { header: "Issues", cell: (b) => b.unmatched + b.duplicates + b.upload_failed },
                { header: "Uploaded", cell: (b) => formatDate(b.created_at) },
              ]}
            />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </QueryState>
    </>
  );
}
