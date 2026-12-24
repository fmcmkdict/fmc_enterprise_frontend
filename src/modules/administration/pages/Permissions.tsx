import { Plus, Trash2 } from "lucide-react";
import { DataTable } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPermission, deletePermission } from "../api";
import { usePermissions, useRefreshAccess } from "../hooks";

export default function Permissions() {
  const query = usePermissions();
  const refresh = useRefreshAccess();
  return (
    <>
      <PageHeader
        title="Permissions"
        actions={
          <FormDialog
            trigger={<Button><Plus /> Add permission</Button>}
            title="Add permission"
            successMessage="Permission created."
            onSubmit={async (form) => {
              await createPermission({ name: String(form.get("name")), description: String(form.get("description")) || null });
              await refresh();
            }}
          >
            <Field label="Name" hint="resource:action, for example leave:approve.">
              {(id) => <Input id={id} name="name" required pattern="[a-z0-9_\-]+:[a-z0-9_\-]+" maxLength={100} />}
            </Field>
            <Field label="Description">{(id) => <Input id={id} name="description" maxLength={255} />}</Field>
          </FormDialog>
        }
      />
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No permissions">
        {(permissions) => (
          <DataTable rows={permissions} rowKey={(p) => p.id} columns={[
            { header: "Permission", cell: (p) => <code>{p.name}</code> },
            { header: "Description", cell: (p) => p.description ?? "—" },
            {
              header: "",
              className: "text-right",
              cell: (p) => (
                <FormDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 /> Delete
                    </Button>
                  }
                  title={`Delete ${p.name}?`}
                  description="It is removed from every role."
                  destructive
                  submitLabel="Delete"
                  onSubmit={async () => { await deletePermission(p.name); await refresh(); }}
                />
              ),
            },
          ]} />
        )}
      </QueryState>
    </>
  );
}
