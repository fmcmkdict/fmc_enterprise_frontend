import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/States";
import type { WorkspaceId } from "@/app/workspaces";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useUser } from "@/modules/auth/useAuth";
import { dashboards } from "./definitions";

const SPAN = { sm: "lg:col-span-2", md: "lg:col-span-3", lg: "lg:col-span-6" };

export default function DashboardPage({ workspace }: { workspace: WorkspaceId }) {
  const { user } = useUser();
  const { title, widgets } = dashboards[workspace];
  return (
    <>
      <PageHeader title={title} description={workspace === "staff" && user ? `Welcome, ${fullName(user)}.` : undefined} />
      {widgets.length === 0 ? (
        <EmptyState title="No dashboard widgets" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-6">
          {widgets.map((w) => (
            <div key={w.id} className={cn("min-w-0", SPAN[w.size])}>
              <w.component />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
