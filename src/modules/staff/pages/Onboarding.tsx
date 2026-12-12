import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { bulkUpload, downloadTemplate } from "../api";
import { useOnboardingBatch, useOnboardingBatches, useRefreshStaff } from "../hooks";

function BatchErrors({ id }: { id: number }) {
  const query = useOnboardingBatch(id);
  return (
    <section className="grid gap-2">
      <h2 className="font-semibold">Rows that failed</h2>
      <QueryState query={query} isEmpty={(b) => !b.errors.length} empty="No row errors">
        {(batch) => (
          <DataTable rows={batch.errors} rowKey={(e) => e.id} columns={[
            { header: "Row", cell: (e) => e.row_number },
            { header: "Record", cell: (e) => e.row_identifier ?? "—" },
            { header: "Field", cell: (e) => e.field_name ?? "—" },
            { header: "Problem", cell: (e) => e.error_message },
          ]} />
        )}
      </QueryState>
    </section>
  );
}

export default function Onboarding() {
  const query = useOnboardingBatches();
  const refresh = useRefreshStaff();
  const [selected, setSelected] = useState<number | null>(null);
  const template = () => downloadTemplate().catch((e) => toast.error(errorMessage(e)));

  return (
    <>
      <PageHeader
        title="Staff Onboarding"
        description="Create many accounts from a CSV or Excel file."
        actions={
          <>
            <Button variant="outline" onClick={template}><Download /> Template</Button>
            <FormDialog
              trigger={<Button><Upload /> Bulk upload</Button>}
              title="Upload staff file"
              submitLabel="Upload"
              successMessage="Upload received. Processing in the background."
              onSubmit={async (form) => { await bulkUpload(form); await refresh(); }}
            >
              <Field label="CSV or Excel file" hint="Up to 15 MB.">
                {(id) => <Input id={id} name="file" type="file" accept=".csv,.xlsx,.xls" required />}
              </Field>
            </FormDialog>
          </>
        }
      />
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No uploads yet">
        {(batches) => (
          <DataTable rows={batches} rowKey={(b) => b.id} columns={[
            { header: "File", cell: (b) => b.original_filename },
            { header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
            { header: "Created", cell: (b) => b.success_count },
            { header: "Failed", cell: (b) => b.failure_count },
            { header: "Date", cell: (b) => formatDate(b.created_at) },
            {
              header: "",
              className: "text-right",
              cell: (b) => (
                <div className="flex justify-end gap-1">
                  {b.failure_count > 0 && <Button variant="ghost" size="sm" onClick={() => setSelected(b.id)}>View errors</Button>}
                  {b.credentials_report_url && (
                    <Button asChild variant="ghost" size="sm"><a href={b.credentials_report_url} target="_blank" rel="noreferrer">Credentials</a></Button>
                  )}
                </div>
              ),
            },
          ]} />
        )}
      </QueryState>
      {selected !== null && <BatchErrors id={selected} />}
    </>
  );
}
