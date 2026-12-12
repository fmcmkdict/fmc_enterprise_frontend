import { useState } from "react";
import { Plus } from "lucide-react";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { DataTable } from "@/components/shared/DataTable";
import { Field, NativeSelect } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveUnit, type Department, type Unit } from "../api";
import { useDepartments, useRefreshStaff, useUnits } from "../hooks";

function UnitDialog({ unit, departments }: { unit?: Unit; departments: Department[] }) {
  const refresh = useRefreshStaff();
  return (
    <FormDialog
      trigger={unit ? <Button variant="ghost" size="sm">Edit</Button> : <Button><Plus /> Add unit</Button>}
      title={unit ? "Edit unit" : "Add unit"}
      successMessage="Unit saved."
      onSubmit={async (form) => {
        await saveUnit(
          {
            name: String(form.get("name")).trim(),
            description: String(form.get("description")).trim() || null,
            department_id: Number(form.get("department_id")),
          },
          unit?.id,
        );
        await refresh();
      }}
    >
      <Field label="Name">{(id) => <Input id={id} name="name" required maxLength={100} defaultValue={unit?.name} />}</Field>
      <Field label="Department">
        {(id) => (
          <NativeSelect id={id} name="department_id" required defaultValue={unit?.department_id ?? ""}>
            <option value="" disabled>Select a department</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </NativeSelect>
        )}
      </Field>
      <Field label="Description">{(id) => <Input id={id} name="description" maxLength={255} defaultValue={unit?.description ?? ""} />}</Field>
    </FormDialog>
  );
}

export default function Units() {
  const units = useUnits();
  const departments = useDepartments().data ?? [];
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const departmentName = (id: number | null) => departments.find((d) => d.id === id)?.name ?? "—";
  return (
    <>
      <PageHeader title="Units" actions={<Can access={rules.staff.orgWrite}><UnitDialog departments={departments} /></Can>} />
      <Input type="search" aria-label="Search units" placeholder="Search units or department..." className="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
      <QueryState query={units} isEmpty={(d) => !d.length} empty="No units yet">
        {(rows) => (
          <DataTable
            rows={rows.filter((u) => `${u.name} ${departmentName(u.department_id)}`.toLowerCase().includes(term))}
            rowKey={(u) => u.id}
            columns={[
              { header: "Name", cell: (u) => <span className="font-medium">{u.name}</span> },
              { header: "Department", cell: (u) => departmentName(u.department_id) },
              { header: "Description", cell: (u) => u.description ?? "—" },
              { header: "", className: "text-right", cell: (u) => <Can access={rules.staff.orgWrite}><UnitDialog unit={u} departments={departments} /></Can> },
            ]}
          />
        )}
      </QueryState>
    </>
  );
}
