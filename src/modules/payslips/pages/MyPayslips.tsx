import { useState } from "react";
import { Download } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { DataTable, Pagination } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatSize, periodLabel } from "@/lib/format";
import { downloadMyPayslip, setEmailPreference } from "../api";
import { useMyPayslip, useMyPayslips } from "../hooks";
import { PeriodFilter } from "../PeriodFilter";
import type { Payslip } from "../types";

function DownloadButton({ payslip }: { payslip: Payslip }) {
  const [pending, setPending] = useState(false);
  const download = async () => {
    setPending(true);
    try {
      await downloadMyPayslip(payslip);
    } catch (error) {
      toast.error(errorMessage(error, "Download failed."));
    } finally {
      setPending(false);
    }
  };
  return (
    <Button variant="outline" size="sm" disabled={!payslip.available || pending} onClick={download}>
      <Download /> {payslip.available ? "Download" : "Unavailable"}
    </Button>
  );
}

function EmailPreference() {
  const set = async (enabled: boolean) => {
    try {
      await setEmailPreference(enabled);
      toast.success(`Payslip emails turned ${enabled ? "on" : "off"}.`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Email me when a payslip is published:</span>
      <Button variant="outline" size="sm" onClick={() => set(true)}>Turn on</Button>
      <Button variant="outline" size="sm" onClick={() => set(false)}>Turn off</Button>
    </div>
  );
}

export default function MyPayslips() {
  const [filters, setFilters] = useState<{ year?: number; month?: number; page: number }>({ page: 1 });
  const query = useMyPayslips({ ...filters, page_size: 12 });
  return (
    <>
      <PageHeader title="My Payslips" description="Your published payslips." />
      <PeriodFilter year={filters.year} month={filters.month} onChange={(p) => setFilters({ ...p, page: 1 })} />
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No published payslips">
        {(data) => (
          <>
            <DataTable
              rows={data.items}
              rowKey={(p) => p.id}
              columns={[
                { header: "Period", cell: (p) => <Link className="font-medium hover:underline" to={`/payslips/${p.id}`}>{periodLabel(p.payroll_year, p.payroll_month)}</Link> },
                { header: "Published", cell: (p) => formatDate(p.published_at) },
                { header: "Size", cell: (p) => formatSize(p.file_size) },
                { header: "", className: "text-right", cell: (p) => <DownloadButton payslip={p} /> },
              ]}
            />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </QueryState>
      <EmailPreference />
    </>
  );
}

export function MyPayslipDetail() {
  const { payslipId = "" } = useParams();
  const query = useMyPayslip(payslipId);
  return (
    <>
      <PageHeader title="Payslip" actions={<Button asChild variant="ghost"><Link to="/payslips">All my payslips</Link></Button>} />
      <QueryState query={query}>
        {(p) => (
          <Card className="max-w-lg">
            <CardContent className="grid gap-3">
              <p className="text-lg font-semibold">{periodLabel(p.payroll_year, p.payroll_month)}</p>
              <dl className="text-muted-foreground grid grid-cols-2 gap-1 text-sm">
                <dt>IPPIS number</dt><dd className="text-foreground">{p.ippis_number ?? "—"}</dd>
                <dt>Published</dt><dd className="text-foreground">{formatDate(p.published_at)}</dd>
                <dt>Version</dt><dd className="text-foreground">{p.version}</dd>
              </dl>
              <div><DownloadButton payslip={p} /></div>
            </CardContent>
          </Card>
        )}
      </QueryState>
    </>
  );
}
