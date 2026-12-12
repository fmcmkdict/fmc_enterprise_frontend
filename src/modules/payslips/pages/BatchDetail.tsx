import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { DataTable, Pagination } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/errors";
import { formatDate, periodLabel, titleCase } from "@/lib/format";
import { useUser } from "@/modules/auth/useAuth";
import { assignGroup, batchAction, batchReasonAction, deleteBatch, discardGroup, type BatchAction } from "../api";
import { isProcessing, useBatch, useProgress, useRefreshPayslips } from "../hooks";
import { PayslipRowActions } from "../PayslipRowActions";
import type { BatchDetail as Batch, Progress } from "../types";
import { actionsFor, isOwnUploadBlocked } from "../workflow";

function ReasonDialog({ label, batchId, action, onDone }: { label: string; batchId: string; action: "reject" | "archive"; onDone: () => Promise<unknown> }) {
  return (
    <FormDialog
      trigger={<Button variant="outline">{label}</Button>}
      title={`${label} batch`}
      description={action === "archive" ? "Archiving removes the stored files for this period." : undefined}
      destructive
      submitLabel={label}
      onSubmit={async (form) => { await batchReasonAction(batchId, action, String(form.get("reason"))); await onDone(); }}
    >
      <Field label="Reason">{(id) => <Textarea id={id} name="reason" required minLength={5} />}</Field>
    </FormDialog>
  );
}

function Actions({ batch }: { batch: Batch }) {
  const { user } = useUser();
  const refresh = useRefreshPayslips();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const allowed = actionsFor(batch.status);
  const ownBlocked = isOwnUploadBlocked(user, batch);

  const run = async (action: BatchAction, done: string) => {
    setPending(true);
    try {
      await batchAction(batch.id, action);
      toast.success(done);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      await refresh();
      setPending(false);
    }
  };

  return (
    <>
      {allowed.process && (
        <Can access={rules.payroll.process}>
          <Button variant="outline" disabled={pending} onClick={() => run("process", "Processing queued.")}>Retry processing</Button>
        </Can>
      )}
      {allowed.edit && (
        <Can access={rules.payroll.review}>
          <Button variant="outline" disabled={pending} onClick={() => run("rematch", "Staff matched again.")}>Re-match staff</Button>
          <Button disabled={pending} onClick={() => run("submit", "Submitted for approval.")}>Submit for approval</Button>
        </Can>
      )}
      {allowed.decide && (
        <>
          <Can access={rules.payroll.approve}>
            <Button disabled={pending || ownBlocked} onClick={() => run("approve", "Batch approved.")}>Approve</Button>
          </Can>
          {!ownBlocked && (
            <Can access={rules.payroll.reject}>
              <ReasonDialog label="Reject" batchId={batch.id} action="reject" onDone={refresh} />
            </Can>
          )}
        </>
      )}
      {allowed.publish && (
        <Can access={rules.payroll.publish}>
          <Button disabled={pending || ownBlocked} onClick={() => run("publish", "Batch published to staff.")}>Publish</Button>
        </Can>
      )}
      {allowed.cancel && (
        <Can access={rules.payroll.cancel}>
          <Button variant="ghost" disabled={pending} onClick={() => run("cancel", "Batch cancelled.")}>Cancel batch</Button>
        </Can>
      )}
      {allowed.archive && (
        <Can access={rules.payroll.archive}>
          <ReasonDialog label="Archive" batchId={batch.id} action="archive" onDone={refresh} />
        </Can>
      )}
      {allowed.remove && (
        <Can access={rules.payroll.remove}>
          <FormDialog
            trigger={<Button variant="ghost">Delete</Button>}
            title="Delete this batch?"
            description="This cannot be undone."
            destructive
            submitLabel="Delete"
            onSubmit={async () => { await deleteBatch(batch.id); navigate("/payslips/batches"); await refresh(); }}
          />
        </Can>
      )}
    </>
  );
}

function Counts({ batch, progress }: { batch: Batch; progress?: Progress }) {
  const live = progress ?? batch;
  const items = [
    ["Pages", live.page_count],
    ["Matched", live.staff_matched],
    ["Unmatched", live.unmatched],
    ["Duplicates", live.duplicates],
    ["Failed uploads", live.upload_failed],
    ["Unassigned pages", live.pages_unassigned],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map(([label, value]) => (
        <Card key={label} className="py-3">
          <CardContent className="px-4">
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="text-2xl font-semibold">{value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function OpenGroups({ batch }: { batch: Batch }) {
  const refresh = useRefreshPayslips();
  const open = batch.groups.filter((g) => g.resolution === "OPEN");
  if (!open.length) return null;
  const discard = async (groupId: string) => {
    try {
      await discardGroup(batch.id, groupId);
    } catch (error) {
      toast.error(errorMessage(error));
    }
    await refresh();
  };
  return (
    <section className="grid gap-2">
      <h2 className="font-semibold">Pages that need attention</h2>
      <DataTable
        rows={open}
        rowKey={(g) => g.id}
        columns={[
          { header: "Pages", cell: (g) => (g.page_start === g.page_end ? g.page_start : `${g.page_start}–${g.page_end}`) },
          { header: "Reason", cell: (g) => titleCase(g.reason) },
          { header: "IPPIS read", cell: (g) => g.extracted_ippis ?? "—" },
          {
            header: "",
            className: "text-right",
            cell: (g) => (
              <Can access={rules.payroll.review}>
                <FormDialog
                  trigger={<Button variant="outline" size="sm">Assign</Button>}
                  title={`Assign pages ${g.page_start}–${g.page_end}`}
                  submitLabel="Assign"
                  onSubmit={async (form) => { await assignGroup(batch.id, g.id, String(form.get("ippis"))); await refresh(); }}
                >
                  <Field label="IPPIS number">
                    {(id) => <Input id={id} name="ippis" required minLength={5} maxLength={20} defaultValue={g.extracted_ippis ?? ""} />}
                  </Field>
                </FormDialog>
                <Button variant="ghost" size="sm" onClick={() => discard(g.id)}>Discard</Button>
              </Can>
            ),
          },
        ]}
      />
    </section>
  );
}

export default function BatchDetail() {
  const { batchId = "" } = useParams();
  const [page, setPage] = useState(1);
  const query = useBatch(batchId, page);
  const processing = isProcessing(query.data?.status);
  const progress = useProgress(batchId, processing);
  const { user } = useUser();

  return (
    <QueryState query={query}>
      {(batch) => (
        <>
          <PageHeader
            title={periodLabel(batch.payroll_year, batch.payroll_month)}
            description={<span className="flex flex-wrap items-center gap-2">{batch.original_filename} <StatusBadge status={batch.status} /></span>}
            actions={<Actions batch={batch} />}
          />
          {isOwnUploadBlocked(user, batch) && ["PENDING_APPROVAL", "APPROVED"].includes(batch.status) && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
              You uploaded this batch, so another officer must approve and publish it.
            </p>
          )}
          {processing && (
            <p role="status" className="text-muted-foreground animate-pulse text-sm">
              Processing in the background. This page updates on its own.
            </p>
          )}
          <Counts batch={batch} progress={processing ? progress.data : undefined} />
          <OpenGroups batch={batch} />
          {batch.errors.length > 0 && (
            <section className="grid gap-2">
              <h2 className="font-semibold">Processing errors</h2>
              <DataTable rows={batch.errors} rowKey={(e) => e.id} columns={[
                { header: "Stage", cell: (e) => titleCase(e.stage) },
                { header: "Message", cell: (e) => e.message },
              ]} />
            </section>
          )}
          <section className="grid gap-2">
            <h2 className="font-semibold">Payslips ({batch.payslip_total})</h2>
            <DataTable
              rows={batch.payslips}
              rowKey={(p) => p.id}
              columns={[
                { header: "IPPIS", cell: (p) => p.ippis_number ?? "—" },
                { header: "Pages", cell: (p) => `${p.page_start}–${p.page_end}` },
                { header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
                { header: "", className: "text-right", cell: (p) => <PayslipRowActions payslip={p} /> },
              ]}
            />
            <Pagination page={page} pageSize={50} total={batch.payslip_total} onChange={setPage} />
          </section>
          {batch.approvals.length > 0 && (
            <section className="grid gap-2">
              <h2 className="font-semibold">Approval history</h2>
              <DataTable rows={batch.approvals} rowKey={(a) => a.id} columns={[
                { header: "Action", cell: (a) => titleCase(a.action) },
                { header: "By", cell: (a) => a.actor_label },
                { header: "Reason", cell: (a) => a.reason ?? "—" },
                { header: "Date", cell: (a) => formatDate(a.created_at) },
              ]} />
            </section>
          )}
        </>
      )}
    </QueryState>
  );
}
