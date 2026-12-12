import { useState } from "react";
import { Plus } from "lucide-react";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { DataTable } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { saveDepartment, type Department } from "../api";
import { useDepartments, useRefreshStaff } from "../hooks";

function DepartmentDialog({ department }: { department?: Department }) {
  const refresh = useRefreshStaff();
  return (
    <FormDialog
      trigger={department ? <Button variant="ghost" size="sm">Edit</Button> : <Button><Plus /> Add department</Button>}
      title={department ? "Edit department" : "Add department"}
      successMessage="Department saved."
      onSubmit={async (form) => {
        await saveDepartment(
          { name: String(form.get("name")).trim(), description: String(form.get("description")).trim() || null },
          department?.id,
        );
        await refresh();
      }}
    >
      <Field label="Name">{(id) => <Input id={id} name="name" required maxLength={100} defaultValue={department?.name} />}</Field>
      <Field label="Description">{(id) => <Input id={id} name="description" maxLength={255} defaultValue={department?.description ?? ""} />}</Field>
    </FormDialog>
  );
}

export default function Departments() {
  const query = useDepartments();
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  return (
    <>
      <PageHeader title="Departments" actions={<Can access={rules.staff.orgWrite}><DepartmentDialog /></Can>} />
      <Input type="search" aria-label="Search departments" placeholder="Search departments..." className="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No departments yet">
        {(departments) => (
          <DataTable
            rows={departments.filter((d) => d.name.toLowerCase().includes(term))}
            rowKey={(d) => d.id}
            columns={[
              { header: "Name", cell: (d) => <span className="font-medium">{d.name}</span> },
              { header: "Description", cell: (d) => d.description ?? "—" },
              { header: "Updated", cell: (d) => formatDate(d.updated_at) },
              { header: "", className: "text-right", cell: (d) => <Can access={rules.staff.orgWrite}><DepartmentDialog department={d} /></Can> },
            ]}
          />
        )}
      </QueryState>
    </>
  );
}
