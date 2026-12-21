import { PageHeader } from "@/components/shared/PageHeader";
import { workspaces, type WorkspaceId } from "@/app/workspaces";
import { useUser } from "@/modules/auth/useAuth";
import { LatestPayslipCard } from "./LatestPayslipCard";
import { PayslipStatCards } from "./PayslipStatCards";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage({ workspace }: { workspace: WorkspaceId }) {
  const { user } = useUser();
  const greeting = greetingForHour(new Date().getHours());
  const title = user?.first_name ? `${greeting}, ${user.first_name}` : greeting;

  return (
    <>
      <PageHeader title={title} description={workspaces[workspace].label} />
      <PayslipStatCards />
      <LatestPayslipCard />
    </>
  );
}
