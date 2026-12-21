import { useState } from "react";
import { CalendarCheck, Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatSize, monthName } from "@/lib/format";
import { downloadLatestPayslip, useLatestPayslip } from "./latestPayslip";

export function LatestPayslipCard() {
  const { data: payslip, isLoading, isError } = useLatestPayslip();
  const [pending, setPending] = useState(false);

  const download = async () => {
    if (!payslip) return;
    setPending(true);
    try {
      await downloadLatestPayslip(payslip);
      toast.success("Payslip downloaded.");
    } catch (error) {
      toast.error(errorMessage(error, "Download failed."));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="from-sky-500/5 via-card to-card relative flex flex-col gap-4 overflow-hidden rounded-xl border bg-gradient-to-br p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-sky-500/20 to-blue-400/20" />
      <div className="flex items-center gap-3.5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
          <FileText className="size-5" />
        </div>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
          </div>
        ) : isError || !payslip ? (
          <p className="text-muted-foreground text-sm">Your latest payslip couldn't be loaded.</p>
        ) : (
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">{monthName(payslip.payroll_month)} {payslip.payroll_year}</h2>
              <Badge className="border-transparent bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400">Latest</Badge>
            </div>
            <p className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
              <CalendarCheck className="size-3.5 text-amber-500" /> Published {formatDate(payslip.published_at)} · PDF, {formatSize(payslip.file_size)}
            </p>
          </div>
        )}
      </div>
      <Button size="sm" onClick={download} disabled={!payslip || pending} className="sm:w-auto">
        {pending ? <Loader2 className="animate-spin" /> : <Download />} Download
      </Button>
    </div>
  );
}
