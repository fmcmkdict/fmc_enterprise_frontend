import {
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  UserRound,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { fullName } from "@/lib/format";
import { useLogout, useUser } from "@/modules/auth/useAuth";
import {
  hasManagementAccess,
  managementNav,
  selfServiceNav,
  type NavItem,
} from "../navigation";
import { availableWorkspaces, workspaces } from "../workspaces";

const isUnder = (pathname: string, to: string) =>
  pathname === to || pathname.startsWith(`${to}/`);

function LinkItem({ item, active }: { item: NavItem; active: boolean }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
        <Link
          to={item.to!}
          aria-current={active ? "page" : undefined}
          onClick={() => setOpenMobile(false)}
        >
          {item.icon && <item.icon />}
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function GroupItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const active = item.children!.some((c) => isUnder(pathname, c.to!));

  // Collapsed to icons there is no room to expand, so the group opens a menu.
  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton isActive={active} aria-label={item.label}>
              {item.icon && <item.icon />}
              <span>{item.label}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start">
            {item.children!.map((child) => (
              <DropdownMenuItem key={child.to} asChild>
                <Link to={child.to!}>{child.label}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible asChild defaultOpen={active} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton>
            {item.icon && <item.icon />}
            <span>{item.label}</span>
            <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.children!.map((child) => (
              <SidebarMenuSubItem key={child.to}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isUnder(pathname, child.to!)}
                >
                  <Link to={child.to!} onClick={() => setOpenMobile(false)}>
                    <span>{child.label}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function AppSidebar() {
  const { pathname } = useLocation();
  const { user } = useUser();
  const logout = useLogout();
  const others = availableWorkspaces(user).filter((w) => w.id !== "staff");
  const management = hasManagementAccess(user) ? managementNav : [];
  const name = user ? fullName(user) : "";
  const { staff } = workspaces;

  // "/leave" and "/payslips" have sibling sub-pages, so only their own detail pages count.
  const selfActive = (to: string) =>
    to === "/payslips"
      ? isUnder(pathname, to) && !/^\/payslips\/(batches|all)/.test(pathname)
      : pathname === to;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to={staff.path}>
                <img
                  src="/images/backgrounds/logo.jpeg"
                  alt=""
                  className="size-10 shrink-0 rounded-lg bg-white object-contain group-data-[collapsible=icon]:size-8"
                />
                <span className="grid text-left text-sm leading-tight">
                  <span className="truncate font-medium">FMC Makurdi</span>
                  <span className="truncate text-xs">My e-portal</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <LinkItem
              item={{ label: staff.label, to: staff.path, icon: staff.icon }}
              active={pathname === staff.path}
            />
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>My Staff Services</SidebarGroupLabel>
          <SidebarMenu>
            {selfServiceNav.map((item) => (
              <LinkItem
                key={item.to}
                item={item}
                active={selfActive(item.to!)}
              />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {others.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Workspaces</SidebarGroupLabel>
            <SidebarMenu>
              {others.map((w) => (
                <LinkItem
                  key={w.id}
                  item={{ label: w.label, to: w.path, icon: w.icon }}
                  active={pathname === w.path}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}

        {management.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Management</SidebarGroupLabel>
            <SidebarMenu>
              {management.map((item) => (
                <GroupItem key={item.label} item={item} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" aria-label="Account menu">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarFallback className="rounded-lg">
                      {name[0] ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-xs">
                      {user?.email ?? user?.username}
                    </span>
                  </span>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="min-w-52"
              >
                <DropdownMenuItem asChild>
                  <Link to="/profile">
                    <UserRound /> My Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
