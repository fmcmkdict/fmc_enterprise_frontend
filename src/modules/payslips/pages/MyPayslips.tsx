import { useState } from "react";
import { Download } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { errorMessage } from "@/lib/errors";
import { formatDate, periodLabel } from "@/lib/format";
import { downloadMyPayslip } from "../api";
import { useMyPayslip } from "../hooks";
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

export default function MyPayslips() {
  return <PageHeader title="My Payslips" />;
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
