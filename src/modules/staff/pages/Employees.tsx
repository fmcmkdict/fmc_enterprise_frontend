import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { DataTable } from "@/components/shared/DataTable";
import { Field, NativeSelect } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRoles } from "@/modules/administration";
import { errorMessage, errorStatus } from "@/lib/errors";
import { fullName } from "@/lib/format";
import { authKeys, useUser } from "@/modules/auth/useAuth";
import type { StaffUser } from "@/modules/auth/types";
import { useQueryClient } from "@tanstack/react-query";
import { assignRoles, registerStaff, removeRole, toggleSuperuser, type RegisteredStaff } from "../api";
import { useDepartments, useRefreshStaff, useStaff, useUnits } from "../hooks";

const PAGE_SIZE = 25;

function RegisterDialog({ onTemporaryPassword }: { onTemporaryPassword: (u: RegisteredStaff) => void }) {
  const departments = useDepartments().data ?? [];
  const units = useUnits().data ?? [];
  const [departmentId, setDepartmentId] = useState("");
  const refresh = useRefreshStaff();
  const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim() || undefined;

  return (
    <FormDialog
      trigger={<Button><UserPlus /> Register staff</Button>}
      title="Register staff"
      description="With an email, an activation link is sent. Without one, you get a temporary password to hand over."
      submitLabel="Register"
      successMessage="Staff account created."
      onOpen={() => setDepartmentId("")}
      onSubmit={async (form) => {
        const created = await registerStaff({
          sur_name: text(form, "sur_name")!,
          first_name: text(form, "first_name")!,
          username: text(form, "username")!,
          email: text(form, "email"),
          ippis_number: text(form, "ippis_number"),
          designation: text(form, "designation"),
          department_id: Number(form.get("department_id")) || undefined,
          unit_id: Number(form.get("unit_id")) || undefined,
        });
        if (created.temporary_password) onTemporaryPassword(created);
        await refresh();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Surname">{(id) => <Input id={id} name="sur_name" required minLength={2} />}</Field>
        <Field label="First name">{(id) => <Input id={id} name="first_name" required minLength={2} />}</Field>
        <Field label="Username">{(id) => <Input id={id} name="username" required minLength={2} maxLength={50} />}</Field>
        <Field label="IPPIS number">{(id) => <Input id={id} name="ippis_number" />}</Field>
        <Field label="Email">{(id) => <Input id={id} name="email" type="email" />}</Field>
        <Field label="Designation">{(id) => <Input id={id} name="designation" />}</Field>
        <Field label="Department">
          {(id) => (
            <NativeSelect id={id} name="department_id" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">None</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </NativeSelect>
          )}
        </Field>
        <Field label="Unit">
          {(id) => (
            <NativeSelect id={id} name="unit_id">
              <option value="">None</option>
              {units.filter((u) => String(u.department_id) === departmentId).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </NativeSelect>
          )}
        </Field>
      </div>
    </FormDialog>
  );
}

/** Role changes can alter the signed-in user's own menu, so reload the profile. */
function useAfterRoleChange() {
  const refresh = useRefreshStaff();
  const queryClient = useQueryClient();
  return () => Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: authKeys.me })]);
}

function RolesCell({ person }: { person: StaffUser }) {
  const after = useAfterRoleChange();

  const revoke = async (roleId: number) => {
    try {
      await removeRole(person.id, roleId);
      toast.success("Role removed.");
      await after();
    } catch (error) {
      toast.error([404, 405].includes(errorStatus(error)!) ? "The server cannot remove roles yet." : errorMessage(error));
    }
  };

  return (
    <div className="flex flex-wrap gap-1">
      {person.roles.map((role) => (
        <span key={role.id} className="bg-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs">
          {role.name}
          {role.name !== "staff" && (
            <button type="button" aria-label={`Remove ${role.name} from ${person.username}`} onClick={() => revoke(role.id)}>
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
    </div>
  );
}

function AssignRoleDialog({ person }: { person: StaffUser }) {
  const roles = useRoles().data ?? [];
  const after = useAfterRoleChange();
  const available = roles.filter((r) => !person.roles.some((has) => has.id === r.id));
  return (
    <FormDialog
      trigger={<Button variant="outline" size="sm">Add role</Button>}
      title={`Add a role to ${fullName(person)}`}
      submitLabel="Add role"
      successMessage="Role added."
      onSubmit={async (form) => { await assignRoles(person.id, [Number(form.get("role"))]); await after(); }}
    >
      <Field label="Role">
        {(id) => (
          <NativeSelect id={id} name="role" required defaultValue="">
            <option value="" disabled>Select a role</option>
            {available.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </NativeSelect>
        )}
      </Field>
    </FormDialog>
  );
}

export default function Employees() {
  const [page, setPage] = useState(1);
  const [temporary, setTemporary] = useState<RegisteredStaff | null>(null);
  const query = useStaff((page - 1) * PAGE_SIZE, PAGE_SIZE);
  const { user } = useUser();
  const after = useAfterRoleChange();

  return (
    <>
      <PageHeader
        title="Employees"
        actions={<Can access={rules.staff.register}><RegisterDialog onTemporaryPassword={setTemporary} /></Can>}
      />
      {temporary && (
        <div role="status" className="flex items-start justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
          <p>
            Temporary password for <strong>{temporary.username}</strong>: <code className="font-semibold">{temporary.temporary_password}</code>.
            It is shown only once.
          </p>
          <Button variant="ghost" size="sm" onClick={() => setTemporary(null)}>Dismiss</Button>
        </div>
      )}
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No staff on this page">
        {(people) => (
          <DataTable
            rows={people}
            rowKey={(p) => p.id}
            columns={[
              { header: "Name", cell: (p) => (<div><p className="font-medium">{fullName(p)}</p><p className="text-muted-foreground text-xs">{p.username}</p></div>) },
              { header: "Email", cell: (p) => p.email ?? "—" },
              { header: "Status", cell: (p) => <StatusBadge status={p.is_active ? "ACTIVE" : "INACTIVE"} /> },
              { header: "Roles", cell: (p) => <RolesCell person={p} /> },
              {
                header: "",
                className: "text-right",
                cell: (p) => (
                  <Can access={rules.admin.assignRoles}>
                    <div className="flex justify-end gap-1">
                      <AssignRoleDialog person={p} />
                      {p.id !== user?.id && (
                        <FormDialog
                          trigger={<Button variant="ghost" size="sm">Superuser</Button>}
                          title={`${p.is_superuser ? "Remove" : "Grant"} superuser for ${fullName(p)}?`}
                          description="A superuser passes every permission check."
                          destructive
                          submitLabel="Confirm"
                          onSubmit={async () => { await toggleSuperuser(p.id); await after(); }}
                        />
                      )}
                    </div>
                  </Can>
                ),
              },
            ]}
          />
        )}
      </QueryState>
      {/* The API returns no total, so offer "Next" while pages come back full. */}
      <div className="flex justify-end gap-3 text-sm">
        <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <span>Page {page}</span>
        <Button variant="outline" size="sm" disabled={(query.data?.length ?? 0) < PAGE_SIZE} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </>
  );
}
