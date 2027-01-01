import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { formatDate, fullName, titleCase } from "@/lib/format";
import type { AuthUser } from "@/modules/auth/types";

const headingClass =
  "text-muted-foreground mb-1 text-xs font-medium tracking-wider uppercase";

/** Everything the signed-in user's own record holds, in a right-hand drawer. */
export function StaffDetailsDrawer({
  user,
  trigger,
}: {
  user: AuthUser;
  trigger: ReactNode;
}) {
  // Roles carry the descriptions; `permission_names` is the effective list.
  const descriptions = new Map(
    user.roles.flatMap((role) =>
      role.permissions.map((p) => [p.name, p.description] as const),
    ),
  );
  const workspaces = [...(user.workspaces ?? [])].sort(
    (a, b) => a.display_order - b.display_order,
  );

  const sections = [
    {
      title: "Personal",
      rows: [
        ["Surname", user.sur_name],
        ["First name", user.first_name],
        ["Other name", user.other_name],
        ["Sex", user.sex && titleCase(user.sex)],
        ["Date of birth", formatDate(user.date_of_birth)],
        ["Email", user.email],
      ],
    },
    {
      title: "Employment",
      rows: [
        ["IPPIS number", user.ippis_number],
        ["File number", user.file_number],
        ["Designation", user.designation],
        ["Department", user.department_name],
        ["Unit", user.unit_name],
        ["Educational qualification", user.educational_qualification],
        ["Date of first appointment", formatDate(user.date_of_first_appointment)],
        ["Date of confirmation", formatDate(user.date_of_confirmation)],
      ],
    },
    {
      title: "Account",
      rows: [
        ["Username", user.username],
        ["Status", user.is_active ? "Active" : "Inactive"],
        ["Roles", user.role_names.map(titleCase).join(", ")],
        ["Account created", formatDate(user.created_at)],
      ],
    },
  ];

  return (
    <Drawer direction="right">
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="flex-row items-start justify-between gap-3 border-b">
          <div className="min-w-0 text-left">
            <DrawerTitle className="wrap-anywhere">
              {fullName(user).trim() || user.username}
            </DrawerTitle>
            <DrawerDescription>Your staff record.</DrawerDescription>
          </div>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close">
              <X />
            </Button>
          </DrawerClose>
        </DrawerHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 text-sm">
          {sections.map(({ title, rows }) => (
            <section key={title}>
              <h3 className={headingClass}>{title}</h3>
              <dl className="divide-y">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground shrink-0">{label}</dt>
                    <dd className="min-w-0 text-right font-medium wrap-anywhere">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          <section>
            <h3 className={headingClass}>Workspaces</h3>
            {workspaces.length === 0 && <p>—</p>}
            <ul className="divide-y">
              {workspaces.map((workspace) => (
                <li key={workspace.slug} className="py-2">
                  <p className="font-medium">{workspace.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {workspace.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className={headingClass}>Permissions available</h3>
            {user.is_superuser && (
              <Badge variant="secondary" className="my-1">
                Superuser: full access
              </Badge>
            )}
            {user.permission_names.length === 0 && !user.is_superuser && <p>—</p>}
            <ul className="divide-y">
              {user.permission_names.map((name) => (
                <li key={name} className="py-2 wrap-anywhere">
                  <p className="font-medium">{name}</p>
                  <p className="text-muted-foreground text-xs">
                    {descriptions.get(name)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
