import { toast } from "sonner";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/errors";
import { approveReplacement, discardPayslip, downloadAnyPayslip, rejectReplacement, replacePayslip, resendEmail } from "./api";
import { useRefreshPayslips } from "./hooks";
import type { Payslip } from "./types";

export function PayslipRowActions({ payslip }: { payslip: Payslip }) {
  const refresh = useRefreshPayslips();
  const run = async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action();
      if (done) toast.success(done);
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="flex justify-end gap-1">
      {payslip.status === "PUBLISHED" && (
        <>
          <Can access={rules.payroll.download}>
            <Button variant="outline" size="sm" disabled={!payslip.available} onClick={() => run(() => downloadAnyPayslip(payslip))}>Download</Button>
          </Can>
          <Can access={rules.payroll.email}>
            <Button variant="ghost" size="sm" onClick={() => run(() => resendEmail(payslip.id), "Email queued.")}>Resend email</Button>
          </Can>
          <Can access={rules.payroll.replace}>
            <FormDialog
              trigger={<Button variant="ghost" size="sm">Replace</Button>}
              title="Replace payslip"
              description="The corrected PDF must be approved before staff can see it."
              submitLabel="Upload correction"
              successMessage="Correction uploaded for approval."
              onSubmit={async (form) => { await replacePayslip(payslip.id, form); await refresh(); }}
            >
              <Field label="Corrected PDF">{(id) => <Input id={id} name="file" type="file" accept="application/pdf" required />}</Field>
              <Field label="Reason">{(id) => <Textarea id={id} name="reason" required minLength={5} />}</Field>
            </FormDialog>
          </Can>
        </>
      )}
      {payslip.status === "PENDING_REPLACEMENT" && (
        <>
          <Can access={rules.payroll.approve}>
            <Button size="sm" onClick={() => run(() => approveReplacement(payslip.id), "Replacement approved.")}>Approve correction</Button>
          </Can>
          <Can access={rules.payroll.reject}>
            <FormDialog
              trigger={<Button variant="ghost" size="sm">Reject</Button>}
              title="Reject correction"
              destructive
              submitLabel="Reject"
              onSubmit={async (form) => { await rejectReplacement(payslip.id, String(form.get("reason"))); await refresh(); }}
            >
              <Field label="Reason">{(id) => <Textarea id={id} name="reason" required minLength={5} />}</Field>
            </FormDialog>
          </Can>
        </>
      )}
      {["UNMATCHED", "DUPLICATE", "UPLOAD_FAILED"].includes(payslip.status) && (
        <Can access={rules.payroll.review}>
          <Button variant="ghost" size="sm" onClick={() => run(() => discardPayslip(payslip.batch_id, payslip.id), "Discarded.")}>Discard</Button>
        </Can>
      )}
    </div>
  );
}
