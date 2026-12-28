import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudDownload, Ellipsis, LoaderCircle, ShieldCheck, ShieldPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Can } from "@/access/PermissionGate";
import { rules } from "@/access/rules";
import { Pagination } from "@/components/shared/DataTable";
import { Field, NativeSelect } from "@/components/shared/Field";
import { FormDialog } from "@/components/shared/FormDialog";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorMessage } from "@/lib/errors";
import { formatDate, fullName } from "@/lib/format";
import { useRoles } from "@/modules/administration";
import { revokeUserRole } from "@/modules/administration/api";
import { authKeys, useUser } from "@/modules/auth/useAuth";
import type { StaffUser } from "@/modules/auth/types";
import { DashboardSearchInput } from "@/modules/dashboard/DashboardSearchInput";
import { assignRoles, toggleSuperuser } from "../api";
import { exportEmployees } from "../exportEmployees";
import { useRefreshStaff, useStaff } from "../hooks";

const PAGE_SIZE = 10;

/** Role changes can alter the signed-in user's own menu, so reload the profile. */
function useAfterRoleChange() {
  const refresh = useRefreshStaff();
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      refresh(),
      queryClient.invalidateQueries({ queryKey: authKeys.me }),
    ]);
}

function RolesCell({ person }: { person: StaffUser }) {
  const after = useAfterRoleChange();

  return (
    <div className="flex min-w-24 max-w-64 flex-wrap gap-1">
      {person.roles.map((role) => (
        <span
          key={role.id}
          className="bg-muted/50 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px]"
        >
          {role.name}
          {role.name !== "staff" && (
            <FormDialog
              trigger={
                <button
                  type="button"
                  aria-label={`Remove ${role.name} from ${person.username}`}
                  className="hover:text-destructive rounded-full p-0.5"
                >
                  <X className="size-3" />
                </button>
              }
              title={`Revoke the ${role.name} role?`}
              description={`${fullName(person)} (@${person.username}) will lose any permissions granted only by this role.`}
              destructive
              submitLabel="Revoke role"
              successMessage="Role revoked."
              onSubmit={async () => {
                await revokeUserRole(person.id, role.id);
                await after();
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

function AssignRoleDialog({ person, onClose }: { person: StaffUser; onClose: () => void }) {
  const roles = useRoles();
  const after = useAfterRoleChange();
  const available = (roles.data ?? []).filter(
    (r) => !person.roles.some((has) => has.id === r.id),
  );
  return (
    <FormDialog
      onClose={onClose}
      title={`Add a role to ${fullName(person)}`}
      submitLabel="Add role"
      successMessage="Role added."
      onSubmit={async (form) => {
        await assignRoles(person.id, [Number(form.get("role"))]);
        await after();
      }}
    >
      <Field label="Role" hint={roles.error ? errorMessage(roles.error) : undefined}>
        {(id) => (
          <NativeSelect id={id} name="role" required defaultValue="">
            <option value="" disabled>
              {roles.isPending ? "Loading roles…" : available.length ? "Select a role" : "No roles available"}
            </option>
            {available.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
    </FormDialog>
  );
}

function EmployeeActions({ person, isSelf }: { person: StaffUser; isSelf: boolean }) {
  const [action, setAction] = useState<"role" | "superuser" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const after = useAfterRoleChange();
  const close = () => {
    setAction(null);
    trigger.current?.focus();
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-8"
            aria-label={`Actions for ${person.username}`}
          >
            <Ellipsis className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
          if (action) event.preventDefault();
        }}>
          <DropdownMenuItem onSelect={() => setAction("role")}>
            <ShieldPlus /> Add role
          </DropdownMenuItem>
          {!isSelf && (
            <DropdownMenuItem onSelect={() => setAction("superuser")}>
              <ShieldCheck /> {person.is_superuser ? "Remove superuser" : "Grant superuser"}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {action === "role" && <AssignRoleDialog person={person} onClose={close} />}
      {action === "superuser" && !isSelf && (
        <FormDialog
          onClose={close}
          title={`${person.is_superuser ? "Remove" : "Grant"} superuser for ${fullName(person)}?`}
          description="A superuser passes every permission check."
          destructive
          submitLabel="Confirm"
          onSubmit={async () => {
            await toggleSuperuser(person.id);
            await after();
          }}
        />
      )}
    </>
  );
}

function ExportButton({ search, disabled }: { search: string; disabled: boolean }) {
  const [job, setJob] = useState<AbortController | null>(null);
  useEffect(() => () => job?.abort(), [job]);

  const download = async () => {
    const controller = new AbortController();
    setJob(controller);
    try {
      await exportEmployees(search, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) toast.error(errorMessage(error));
    } finally {
      setJob(null);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="bg-muted/40 gap-1.5 border-transparent text-xs shadow-none"
      disabled={disabled || !!job}
      title="Download all matching employees as CSV"
      onClick={download}
    >
      {job ? <LoaderCircle className="animate-spin" /> : <CloudDownload />}
      {job ? "Exporting…" : "Export"}
    </Button>
  );
}

export default function Employees() {
  const [term, setTerm] = useState("");
  const [{ search, page }, setDirectory] = useState({ search: "", page: 1 });
  const query = useStaff({
    search,
    skip: (page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  });
  const { user } = useUser();

  useEffect(() => {
    const next = term.trim();
    if (next === search) return;
    const timer = window.setTimeout(
      () => {
        setDirectory({ search: next, page: 1 });
      },
      next ? 300 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [term, search]);

  return (
    <section className="@container/directory min-w-0 space-y-3" aria-labelledby="employees-heading">
      <h1 id="employees-heading" className="sr-only">Employees</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form
          role="search"
          className="min-w-0 max-w-sm flex-[1_1_12rem]"
          onSubmit={(event) => {
            event.preventDefault();
            setDirectory({ search: term.trim(), page: 1 });
          }}
        >
          <DashboardSearchInput
            aria-label="Search employees"
            placeholder="Search employees"
            className="bg-muted/50 h-8 rounded-md"
            maxLength={100}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </form>
        <ExportButton
          search={search}
          disabled={!query.data?.total || term.trim() !== search}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(data) => !data.items.length}
        empty={search ? "No matching employees" : "No employees found"}
      >
        {({ items }) => (
          <Table aria-label="Employees" className="text-xs @max-2xl/directory:block">
            <TableHeader className="@max-2xl/directory:sr-only [&_th]:text-muted-foreground [&_th]:h-9 [&_th]:text-[10px] [&_th]:tracking-wider [&_th]:uppercase">
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="bg-background sticky right-0 w-16 text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="text-muted-foreground @max-2xl/directory:block @max-2xl/directory:divide-y">
              {items.map((person) => (
                <TableRow
                  key={person.id}
                  className="group @2xl/directory:border-0 @2xl/directory:[&>td]:py-1.5 @max-2xl/directory:grid @max-2xl/directory:grid-cols-[minmax(0,1fr)_auto_2rem] @max-2xl/directory:items-center @max-2xl/directory:gap-x-2 @max-2xl/directory:gap-y-1 @max-2xl/directory:py-3 @max-2xl/directory:[&>td]:p-0 @max-2xl/directory:[&>td]:whitespace-normal @max-2xl/directory:[&>td]:wrap-anywhere"
                >
                  <TableCell className="text-foreground font-medium">{fullName(person)}</TableCell>
                  <TableCell className="col-span-2 row-start-2">{person.username}</TableCell>
                  <TableCell className="col-span-full row-start-3">{person.email || "—"}</TableCell>
                  <TableCell className="col-start-2 row-start-1">
                    <span className="inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase">
                      {person.is_active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="col-span-2 row-start-4">
                    <RolesCell person={person} />
                    {person.is_superuser && <span className="text-foreground text-[11px]">Superuser</span>}
                  </TableCell>
                  <TableCell className="col-span-full row-start-5 @max-2xl/directory:text-[11px]">
                    <span className="@2xl/directory:hidden">Created </span>{formatDate(person.created_at)}
                  </TableCell>
                  <TableCell className="col-start-3 row-span-2 row-start-1 text-center @2xl/directory:sticky @2xl/directory:right-0 @2xl/directory:bg-background @2xl/directory:group-hover:bg-muted">
                    <Can access={rules.admin.assignRoles}>
                      <EmployeeActions person={person} isSelf={person.id === user?.id} />
                    </Can>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryState>
      {query.data && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <span role="status" className="text-muted-foreground text-xs">
            {query.data.total.toLocaleString("en-NG")}{" "}
            {query.data.total === 1 ? "employee" : "employees"}
          </span>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={query.data.total}
            onChange={(next) => setDirectory({ search, page: next })}
          />
        </div>
      )}
    </section>
  );
}
