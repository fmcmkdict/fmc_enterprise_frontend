import { Fragment, Suspense } from "react";
import { Outlet, useMatches } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { LoadingState } from "@/components/shared/States";
import { AppSidebar } from "./AppSidebar";
import { Forbidden } from "../guards";
import { availableWorkspaces, type WorkspaceId } from "../workspaces";
import { useUser } from "@/modules/auth/useAuth";

export interface RouteHandle {
  crumb?: string;
  workspace?: WorkspaceId;
}

export default function AppShell() {
  const handles = useMatches().map((m) => (m.handle ?? {}) as RouteHandle);
  const crumbs = handles.flatMap((h) => (h.crumb ? [h.crumb] : []));
  const { user } = useUser();
  // The current workspace comes from the route, never from stored state.
  const workspaceId = [...handles].reverse().find((h) => h.workspace)?.workspace ?? "staff";
  const workspace = availableWorkspaces(user).find((w) => w.id === workspaceId);
  if (!workspace) return <Forbidden />;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              {crumbs.map((crumb, i) => (
                <Fragment key={crumb}>
                  {i > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem><BreadcrumbPage>{crumb}</BreadcrumbPage></BreadcrumbItem>
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <span className="bg-muted ml-auto hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:flex">
            <workspace.icon className="size-3.5" />
            {workspace.label.replace(" Dashboard", "")} workspace
          </span>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
