import { useState, type FormEvent } from "react";
import { IdCard, KeyRound, LoaderCircle, Search, ShieldCheck, ShieldPlus, UserRound, X } from "lucide-react";
import { FormDialog } from "@/components/shared/FormDialog";
import { LoadingState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage, errorStatus } from "@/lib/errors";
import { formatDate, fullName } from "@/lib/format";
import type { Role, UserAccess } from "@/modules/auth/types";
import { revokeUserRole } from "@/modules/administration/api";
import { assignRoles } from "@/modules/staff/api";
import { useRefreshStaff } from "@/modules/staff/hooks";
import { useRefreshAccess, useRoles, useUserSearch } from "@/modules/administration/hooks";

/** Every account keeps the staff role, as the Roles screen also enforces. */
const BASE_ROLE = "staff";

/** Role changes can alter the signed-in user's own menu, so reload access and the profile. */
function useAfterRoleChange() {
  const refreshAccess = useRefreshAccess();
  const refreshStaff = useRefreshStaff();
  return () => Promise.all([refreshAccess(), refreshStaff()]);
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-1 text-sm font-medium wrap-anywhere">{value}</dd>
    </div>
  );
}

function AttachRolesDialog({ user }: { user: UserAccess }) {
  const roles = useRoles().data ?? [];
  const after = useAfterRoleChange();
  const held = new Set(user.roles.map((r) => r.id));
  const available = roles.filter((r) => !held.has(r.id));

  return (
    <FormDialog
      trigger={
        <Button size="sm" disabled={!available.length}>
          <ShieldPlus /> Attach roles
        </Button>
      }
      title={`Attach roles to ${fullName(user)}`}
      description="Permissions from every role a user holds add up."
      submitLabel="Attach"
      successMessage="Roles attached."
      onSubmit={async (form) => {
        const roleIds = form.getAll("role").map(Number);
        if (!roleIds.length) throw new Error("Select at least one role.");
        await assignRoles(user.id, roleIds);
        await after();
      }}
    >
      <fieldset className="grid max-h-72 gap-2 overflow-y-auto">
        <legend className="sr-only">Roles</legend>
        {available.map((role) => (
          <label key={role.id} className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="role" value={role.id} className="mt-1" />
            <span>
              <span className="font-medium">{role.name}</span>
              <span className="text-muted-foreground block text-xs">
                {role.description ?? `${role.permissions.length} permissions`}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
    </FormDialog>
  );
}

function RevokeRoleDialog({ user, role }: { user: UserAccess; role: Role }) {
  const after = useAfterRoleChange();
  return (
    <FormDialog
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive size-7 rounded-full"
          aria-label={`Revoke ${role.name} from ${user.username}`}
          title={`Revoke ${role.name}`}
        >
          <X className="size-3" />
        </Button>
      }
      title={`Revoke the ${role.name} role?`}
      description={`${fullName(user)} loses the permissions this role grants.`}
      destructive
      submitLabel="Revoke"
      successMessage="Role revoked."
      onSubmit={async () => {
        await revokeUserRole(user.id, role.id);
        await after();
      }}
    />
  );
}

function UserAccessDetails({ user }: { user: UserAccess }) {
  return (
    <div className="divide-y">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 wrap-anywhere">
            <h3 className="text-base font-semibold tracking-tight">{fullName(user)}</h3>
            <p className="text-muted-foreground text-xs">
              @{user.username} · IPPIS {user.ippis_number ?? "—"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={user.is_active ? "ACTIVE" : "INACTIVE"} />
          {user.is_superuser && <Badge>Superuser</Badge>}
          {user.must_change_password && <Badge variant="outline">Password change pending</Badge>}
        </div>
      </div>

      <dl className="grid gap-3 py-3 @sm:grid-cols-2 @3xl:grid-cols-[2fr_1fr_1fr_1fr]">
        <Detail label="Email" value={user.email ?? "—"} />
        <Detail label="Username" value={user.username} />
        <Detail label="IPPIS number" value={user.ippis_number ?? "—"} />
        <Detail label="Created" value={formatDate(user.created_at)} />
      </dl>

      <section className="space-y-2 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="text-primary size-4" aria-hidden="true" />
            Roles ({user.roles.length})
          </h4>
          <AttachRolesDialog user={user} />
        </div>
        {user.roles.length === 0 ? (
          <p className="text-muted-foreground text-sm">This user holds no roles.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {user.roles.map((role) => (
              <li
                key={role.id}
                className="bg-muted/50 flex max-w-full flex-wrap items-center gap-2 rounded-xl border py-1 pr-1 pl-3 text-xs"
              >
                <span className="font-semibold wrap-anywhere">{role.name}</span>
                <span className="text-muted-foreground">
                  {role.permissions.length} {role.permissions.length === 1 ? "permission" : "permissions"}
                </span>
                {role.name === BASE_ROLE ? (
                  <span className="bg-primary/10 text-primary rounded-lg px-2 py-1.5 font-medium" title="Every account keeps the staff role.">
                    Required
                  </span>
                ) : (
                  <RevokeRoleDialog user={user} role={role} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2 pt-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="text-primary size-4" aria-hidden="true" />
          Effective permissions ({user.permission_names.length})
        </h4>
        {user.permission_names.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No permissions. {user.is_superuser && "As a superuser this account still passes every check."}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {user.permission_names.map((name) => (
              <Badge key={name} variant="secondary" className="max-w-full py-1 font-mono whitespace-normal wrap-anywhere">
                {name}
              </Badge>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function UserAccessSearch() {
  const [term, setTerm] = useState("");
  const [ippis, setIppis] = useState("");
  const query = useUserSearch(ippis);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = term.trim();
    if (!next) return;
    if (next === ippis) void query.refetch();
    else setIppis(next);
  };

  const notFound = errorStatus(query.error) === 404;

  return (
    <Card className="@container gap-0 py-0">
      <div className="from-primary/5 to-primary/10 rounded-xl bg-linear-to-br px-4 py-3">
        <div className="grid items-center gap-3 @4xl:grid-cols-[1fr_28rem] @4xl:gap-6">
          <CardHeader className="gap-0.5 px-0">
            <CardTitle className="text-base tracking-tight">Find a user</CardTitle>
            <CardDescription>
              Enter a staff member’s IPPIS number to review permissions and manage roles.
            </CardDescription>
          </CardHeader>
          <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
            <div className="grid min-w-0 max-w-80 flex-[1_1_10rem] gap-1.5">
              <Label htmlFor="ippis-search">IPPIS number</Label>
              <div className="relative">
                <IdCard className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
                <Input
                  id="ippis-search"
                  name="ippis"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 317752"
                  className="bg-background focus-visible:border-primary focus-visible:ring-primary/20 rounded-lg pl-10 tabular-nums dark:bg-background"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                />
              </div>
            </div>
            <Button type="submit" className="rounded-lg" disabled={!term.trim() || query.isFetching}>
              {query.isFetching ? <LoaderCircle className="motion-safe:animate-spin" /> : <Search />}
              {query.isFetching ? "Searching..." : "Search"}
            </Button>
            {ippis && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setTerm("");
                  setIppis("");
                }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>
      </div>
      {(query.isFetching || query.error || query.data) && (
        <CardContent className="space-y-3 border-t px-4 py-3">
          {query.isFetching && query.data === undefined && <LoadingState />}
          {!query.isFetching && notFound && (
            <p role="status" className="text-muted-foreground text-sm wrap-anywhere">
              No user holds IPPIS number <span className="font-medium">{ippis}</span>.
            </p>
          )}
          {!query.isFetching && query.error !== null && !notFound && (
            <p role="alert" className="text-destructive text-sm wrap-anywhere">
              {errorMessage(query.error)}
            </p>
          )}
          {query.data && <UserAccessDetails user={query.data} />}
        </CardContent>
      )}
    </Card>
  );
}
