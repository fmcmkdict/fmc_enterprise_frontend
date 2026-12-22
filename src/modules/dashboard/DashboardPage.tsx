import { PageHeader } from "@/components/shared/PageHeader";
import { workspaces, type WorkspaceId } from "@/app/workspaces";
import { DashboardContent } from "./DashboardContent";

export default function DashboardPage({ workspace }: { workspace: WorkspaceId }) {
  return (
    <>
      <PageHeader
        title={workspaces[workspace].label}
        description={
          workspace === "admin"
            ? "Live counts for roles, permissions, departments, and units."
            : "Sample dashboard data for preview. No live records are loaded."
        }
      />
      <DashboardContent workspace={workspace} />
    </>
  );
}
