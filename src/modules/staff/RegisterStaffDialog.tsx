import { useState, type ReactElement } from "react";
import { UserPlus } from "lucide-react";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { Field, NativeSelect } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerStaff, type RegisteredStaff } from "./api";
import { useDepartments, useRefreshStaff, useUnits } from "./hooks";

function OrganizationFields() {
  const departments = useDepartments();
  const units = useUnits();
  const [departmentId, setDepartmentId] = useState("");

  return (
    <>
      <Field label="Department">
        {(id) => (
          <NativeSelect
            id={id}
            name="department_id"
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
          >
            <option value="">None</option>
            {departments.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </NativeSelect>
        )}
      </Field>
      <Field label="Unit">
        {(id) => (
          <NativeSelect key={departmentId} id={id} name="unit_id" disabled={!departmentId}>
            <option value="">None</option>
            {units.data?.filter((u) => String(u.department_id) === departmentId)
              .map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </NativeSelect>
        )}
      </Field>
    </>
  );
}

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export function RegisterStaffDialog({
  trigger = <Button><UserPlus /> Register staff</Button>,
  onTemporaryPassword,
}: {
  trigger?: ReactElement;
  onTemporaryPassword: (user: RegisteredStaff | null) => void;
}) {
  const refresh = useRefreshStaff();

  return (
    <Can access={rules.staff.register}>
      <FormDialog
        trigger={trigger}
        title="Register staff"
        description="Enter an email to send an activation link, or leave it blank to receive a temporary password."
        submitLabel="Register"
        successMessage="Staff account created."
        onSubmit={async (form) => {
          const sur_name = text(form, "sur_name");
          const first_name = text(form, "first_name");
          const username = text(form, "username");
          if (sur_name.length < 2 || first_name.length < 2 || username.length < 2) {
            throw new Error("Surname, first name and username must each have at least two characters.");
          }
          const created = await registerStaff({
            sur_name,
            first_name,
            username,
            email: text(form, "email") || undefined,
            ippis_number: text(form, "ippis_number") || undefined,
            designation: text(form, "designation") || undefined,
            department_id: Number(form.get("department_id")) || undefined,
            unit_id: Number(form.get("unit_id")) || undefined,
          });
          onTemporaryPassword(created.temporary_password ? created : null);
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
          <OrganizationFields />
        </div>
      </FormDialog>
    </Can>
  );
}

export function TemporaryPasswordNotice({ user, onDismiss }: { user: RegisteredStaff; onDismiss: () => void }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <p className="wrap-anywhere">
        Temporary password for <strong>{user.username}</strong>: <code className="font-semibold">{user.temporary_password}</code>.
        It is shown only once.
      </p>
      <Button variant="ghost" size="sm" onClick={onDismiss}>Dismiss</Button>
    </div>
  );
}
