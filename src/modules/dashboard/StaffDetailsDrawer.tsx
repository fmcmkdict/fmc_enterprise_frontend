import type { ReactNode } from "react";
import {
  Briefcase,
  LayoutGrid,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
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

function Section({
  title,
  icon: Icon,
  tint,
  count,
  order,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tint: string;
  count?: number;
  /** Position in the drawer; sections fade in one after another. */
  order: number;
  children: ReactNode;
}) {
  return (
    <section
      className="bg-card motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 fill-mode-backwards rounded-2xl p-3.5 duration-500"
      style={{ animationDelay: `${order * 70}ms` }}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <span
          className={`${tint} grid size-7 place-items-center rounded-full text-zinc-900`}
        >
          <Icon aria-hidden="true" className="size-3.5" />
        </span>
        <h3 className="text-xs font-semibold">{title}</h3>
        {count !== undefined && (
          <span className="text-muted-foreground ml-auto tabular-nums">
            {count}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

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
      icon: UserRound,
      tint: "bg-[#f9d778]",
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
      icon: Briefcase,
      tint: "bg-[#cddfec]",
      rows: [
        ["IPPIS number", user.ippis_number],
        ["File number", user.file_number],
        ["Designation", user.designation],
        ["Department", user.department_name],
        ["Unit", user.unit_name],
        ["Educational qualification", user.educational_qualification],
        [
          "Date of first appointment",
          formatDate(user.date_of_first_appointment),
        ],
        ["Date of confirmation", formatDate(user.date_of_confirmation)],
      ],
    },
    {
      title: "Account",
      icon: UsersRound,
      tint: "bg-[#e6d6eb]",
      rows: [
        ["Username", user.username],
        ["Account created", formatDate(user.created_at)],
      ],
    },
  ];

  const name = fullName(user).trim() || user.username;
  const initials = [user.first_name, user.sur_name]
    .map((part) => part?.trim()[0])
    .join("");

  return (
    <Drawer direction="right">
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="overflow-hidden bg-[#f6f6f7] text-xs data-[vaul-drawer-direction=right]:w-[92%] data-[vaul-drawer-direction=right]:rounded-l-3xl data-[vaul-drawer-direction=right]:border-l-0 data-[vaul-drawer-direction=right]:sm:max-w-md dark:bg-zinc-950">
        <DrawerHeader className="relative items-center gap-1 bg-gradient-to-br from-[#e6d6eb] via-[#dbe0ee] to-[#cddfec] px-4 py-5 text-center text-zinc-900 md:text-center">
          <DrawerClose asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
              className="absolute top-3 right-3 size-8 rounded-full bg-white/60 hover:bg-white hover:text-zinc-900"
            >
              <X />
            </Button>
          </DrawerClose>
          <div
            aria-hidden="true"
            className="mb-1.5 grid size-16 place-items-center rounded-full bg-white text-xl font-medium uppercase shadow-sm ring-4 ring-white/50"
          >
            {initials || user.username[0]}
          </div>
          <DrawerTitle className="text-sm text-zinc-900 wrap-anywhere">
            {name}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Your staff record.
          </DrawerDescription>
          <p className="text-zinc-600 wrap-anywhere">
            {user.designation || `@${user.username}`}
          </p>
          <ul className="mt-2 flex flex-wrap justify-center gap-1.5 text-[10px] font-medium">
            <li className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${user.is_active ? "bg-emerald-500" : "bg-zinc-400"}`}
              />
              {user.is_active ? "Active" : "Inactive"}
            </li>
            {user.role_names.map((role) => (
              <li key={role} className="rounded-full bg-white/60 px-2.5 py-1">
                {titleCase(role)}
              </li>
            ))}
          </ul>
        </DrawerHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto scroll-smooth p-3">
          {sections.map(({ title, icon, tint, rows }, i) => (
            <Section
              key={title}
              title={title}
              icon={icon}
              tint={tint}
              order={i}
            >
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3">
                {rows.map(([label, value]) => (
                  <div
                    key={label}
                    // Long addresses get the full row.
                    className={`min-w-0 ${label === "Email" ? "col-span-2" : ""}`}
                  >
                    <dt className="text-[11px] text-zinc-800 dark:text-zinc-300">
                      {label}
                    </dt>
                    <dd className="font-medium wrap-anywhere">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          ))}

          <Section
            title="Workspaces"
            icon={LayoutGrid}
            tint="bg-[#cfe8dc]"
            count={workspaces.length}
            order={sections.length}
          >
            {workspaces.length === 0 && <p>—</p>}
            <ul className="grid grid-cols-2 gap-2">
              {workspaces.map((workspace) => (
                <li
                  key={workspace.slug}
                  className="bg-muted/60 hover:bg-muted rounded-xl p-2.5 transition-colors"
                >
                  <p className="font-medium">{workspace.name}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-zinc-800 dark:text-zinc-300">
                    {workspace.description}
                  </p>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="Permissions available"
            icon={ShieldCheck}
            tint="bg-[#f6d3cc]"
            count={user.permission_names.length}
            order={sections.length + 1}
          >
            {user.is_superuser && (
              <p className="mb-2 rounded-xl bg-[#e6d6eb] px-2.5 py-2 font-medium text-zinc-900">
                Superuser: full access
              </p>
            )}
            {user.permission_names.length === 0 && !user.is_superuser && (
              <p>—</p>
            )}
            <ul className="space-y-1">
              {user.permission_names.map((permission) => (
                <li
                  key={permission}
                  className="hover:bg-muted/60 rounded-lg px-2 py-1.5 wrap-anywhere transition-colors"
                >
                  <p className="font-mono text-[11px] font-medium">
                    {permission}
                  </p>
                  <p className="text-[10px] text-zinc-800 dark:text-zinc-300">
                    {descriptions.get(permission)}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
