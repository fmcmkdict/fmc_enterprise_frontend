import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { DataTable } from "@/components/shared/DataTable";
import { Field } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Role } from "@/modules/auth/types";
import { createRole, deleteRole, setRolePermissions } from "../api";
import { usePermissions, useRefreshAccess, useRoles } from "../hooks";

function PermissionsDialog({ role }: { role: Role }) {
  const permissions = usePermissions().data ?? [];
  const refresh = useRefreshAccess();
  const held = new Set(role.permissions.map((p) => p.name));
  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="sm">
          <ShieldCheck className="text-primary" /> Edit permissions
        </Button>
      }
      title={`Permissions for ${role.name}`}
      successMessage="Permissions updated."
      onSubmit={async (form) => {
        await setRolePermissions(
          role.name,
          form.getAll("permission").map(String),
        );
        await refresh();
      }}
    >
      <fieldset className="grid max-h-72 gap-2 overflow-y-auto">
        <legend className="sr-only">Permissions</legend>
        {permissions.map((p) => (
          <label key={p.id} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              name="permission"
              value={p.name}
              defaultChecked={held.has(p.name)}
              className="mt-1"
            />
            <span>
              <span className="font-medium">{p.name}</span>
              {p.description && (
                <span className="text-muted-foreground block text-xs">
                  {p.description}
                </span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
    </FormDialog>
  );
}

export default function Roles() {
  const query = useRoles();
  const refresh = useRefreshAccess();
  return (
    <>
      <PageHeader
        title="Roles"
        description="A user may hold several roles; their permissions add up."
        actions={
          <FormDialog
            trigger={
              <Button>
                <Plus /> Add role
              </Button>
            }
            title="Add role"
            successMessage="Role created."
            onSubmit={async (form) => {
              await createRole({
                name: String(form.get("name")),
                description: String(form.get("description")) || null,
              });
              await refresh();
            }}
          >
            <Field label="Name" hint="Lowercase, for example unit_head.">
              {(id) => (
                <Input
                  id={id}
                  name="name"
                  required
                  pattern="[a-z][a-z0-9_\-]*"
                  maxLength={50}
                />
              )}
            </Field>
            <Field label="Description">
              {(id) => <Input id={id} name="description" maxLength={255} />}
            </Field>
          </FormDialog>
        }
      />
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No roles">
        {(roles) => (
          <DataTable
            rows={roles}
            rowKey={(r) => r.id}
            columns={[
              {
                header: "Role",
                cell: (r) => <span className="font-medium">{r.name}</span>,
              },
              { header: "Description", cell: (r) => r.description ?? "—" },
              { header: "Permissions", cell: (r) => r.permissions.length },
              {
                header: "",
                className: "text-right",
                cell: (r) => (
                  <div className="flex justify-end gap-1">
                    <PermissionsDialog role={r} />
                    {/* Every account must keep the staff role. */}
                    {r.name === "staff" ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {/* The span keeps the hover and focus targets alive: a disabled button has no pointer events. */}
                          <span
                            tabIndex={0}
                            className="inline-flex rounded-md outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled
                              className="text-destructive"
                            >
                              <Trash2 /> Delete
                            </Button>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          Every account must keep the staff role, so it cannot
                          be deleted.
                        </TooltipContent>
                      </Tooltip>
                    ) : (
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
                        title={`Delete the ${r.name} role?`}
                        description="Everyone holding it loses its permissions."
                        destructive
                        submitLabel="Delete"
                        onSubmit={async () => {
                          await deleteRole(r.name);
                          await refresh();
                        }}
                      />
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </>
  );
}
