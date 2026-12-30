import { PageHeader } from "@/components/shared/PageHeader";
import { workspaces, type WorkspaceId } from "@/app/workspaces";
import { DashboardContent } from "./DashboardContent";
import { HrDashboardHeader } from "./HrDashboard";
import { StaffDashboard } from "./StaffDashboard";
import { UploadLocationsDialog } from "./UploadLocationsDialog";

export default function DashboardPage({ workspace }: { workspace: WorkspaceId }) {
  if (workspace === "staff") return <StaffDashboard />;

  return (
    <>
      {workspace === "hr" ? <HrDashboardHeader /> : (
        <PageHeader
          title={workspaces[workspace].label}
          actions={workspace === "admin" ? <UploadLocationsDialog /> : undefined}
          description={
            workspace === "admin"
              ? "Live counts for roles, permissions, departments, and units."
              : "Sample dashboard data for preview. No live records are loaded."
          }
        />
      )}
      <DashboardContent workspace={workspace} />
    </>
  );
}
