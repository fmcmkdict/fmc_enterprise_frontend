import { DataTable, type Column } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, titleCase } from "@/lib/format";
import { actOnRequest } from "./api";
import { useRefreshLeave } from "./hooks";
import type { LeaveAction, LeaveRequest } from "./types";

function ActionButton({ request, action }: { request: LeaveRequest; action: LeaveAction }) {
  const refresh = useRefreshLeave();
  const negative = action === "reject" || action === "cancel";
  return (
    <FormDialog
      trigger={<Button size="sm" variant={negative ? "ghost" : "default"}>{titleCase(action)}</Button>}
      title={`${titleCase(action)} leave request`}
      description={`${request.leave_type_name}, ${formatDate(request.start_date)} to ${formatDate(request.end_date)}`}
      submitLabel={titleCase(action)}
      destructive={negative}
      successMessage="Done."
      onSubmit={async (form) => {
        await actOnRequest(request.id, action, String(form.get("comment") ?? ""));
        await refresh();
      }}
    >
      <Field label={action === "reject" ? "Reason" : "Comment (optional)"}>
        {(id) => <Textarea id={id} name="comment" required={action === "reject"} />}
      </Field>
    </FormDialog>
  );
}

export function RequestTable({ rows, showApplicant }: { rows: LeaveRequest[]; showApplicant?: boolean }) {
  const columns: Column<LeaveRequest>[] = [
    { header: "Type", cell: (r) => r.leave_type_name },
    { header: "From", cell: (r) => formatDate(r.start_date) },
    { header: "To", cell: (r) => formatDate(r.end_date) },
    { header: "Days", cell: (r) => r.working_days },
    { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      header: "",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          {r.allowed_actions.map((a) => <ActionButton key={a} request={r} action={a} />)}
        </div>
      ),
    },
  ];
  if (showApplicant) {
    columns.unshift({
      header: "Staff",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.applicant.full_name}</p>
          <p className="text-muted-foreground text-xs">{r.applicant.unit_name ?? r.applicant.department_name}</p>
        </div>
      ),
    });
  }
  return <DataTable rows={rows} rowKey={(r) => r.id} columns={columns} />;
}
