import { useState } from "react";
import { Link } from "react-router-dom";
import { DataTable, Pagination } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { periodLabel } from "@/lib/format";
import { useAllPayslips } from "../hooks";
import { PayslipRowActions } from "../PayslipRowActions";
import { PeriodFilter } from "../PeriodFilter";

export default function AllPayslips() {
  const [filters, setFilters] = useState<{ year?: number; month?: number; page: number }>({ page: 1 });
  const query = useAllPayslips({ ...filters, page_size: 20 });
  return (
    <>
      <PageHeader title="All Payslips" description="Individual payslips across every payroll batch." />
      <PeriodFilter year={filters.year} month={filters.month} onChange={(p) => setFilters({ ...p, page: 1 })} />
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No payslips match">
        {(data) => (
          <>
            <DataTable
              rows={data.items}
              rowKey={(p) => p.id}
              columns={[
                { header: "IPPIS", cell: (p) => p.ippis_number ?? "—" },
                { header: "Period", cell: (p) => <Link className="hover:underline" to={`/payslips/batches/${p.batch_id}`}>{periodLabel(p.payroll_year, p.payroll_month)}</Link> },
                { header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
                { header: "Email", cell: (p) => p.email_status ?? "—" },
                { header: "", className: "text-right", cell: (p) => <PayslipRowActions payslip={p} /> },
              ]}
            />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </QueryState>
    </>
  );
}
