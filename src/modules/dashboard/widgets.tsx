import { Link } from "react-router-dom";
import { QueryState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDate, periodLabel } from "@/lib/format";
import { useRoles } from "@/modules/administration";
import { useLeaveQueue, useMyBalances, useMyRequests } from "@/modules/leave/hooks";
import type { QueueStage } from "@/modules/leave/types";
import { useBatches, useMyPayslips } from "@/modules/payslips/hooks";
import { useDepartments, useOnboardingBatches, useUnits } from "@/modules/staff/hooks";
import { Figure, List, WidgetCard } from "./WidgetCard";

// ---- Staff ----
export function MyBalanceWidget() {
  const query = useMyBalances();
  return (
    <WidgetCard title="Leave balance" to="/leave/balance">
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No balance set">
        {(balances) => <List items={balances.map((b) => ({ key: b.leave_type_id, left: b.leave_type_name, right: `${b.remaining_days} / ${b.entitled_days} days` }))} />}
      </QueryState>
    </WidgetCard>
  );
}

export function MyRequestsWidget() {
  const query = useMyRequests({ page: 1, page_size: 5 });
  return (
    <WidgetCard title="Recent leave applications" to="/leave">
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No applications yet">
        {(data) => <List items={data.items.map((r) => ({ key: r.id, left: `${r.leave_type_name}, ${formatDate(r.start_date)}`, right: <StatusBadge status={r.status} /> }))} />}
      </QueryState>
    </WidgetCard>
  );
}

export function MyPayslipsWidget() {
  const query = useMyPayslips({ page: 1, page_size: 4 });
  return (
    <WidgetCard title="Latest payslips" to="/payslips">
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No payslips yet">
        {(data) => (
          <List items={data.items.map((p) => ({
            key: p.id,
            left: periodLabel(p.payroll_year, p.payroll_month),
            right: <Link className="underline" to={`/payslips/${p.id}`}>Open</Link>,
          }))} />
        )}
      </QueryState>
    </WidgetCard>
  );
}

// ---- Leave queues (Department and HR) ----
function QueueCount({ title, to, stage }: { title: string; to: string; stage: QueueStage }) {
  const query = useLeaveQueue({ stage, page: 1, page_size: 5 });
  return (
    <WidgetCard title={title} to={to}>
      <QueryState query={query}>
        {(data) => (
          <>
            <Figure value={data.total} label="waiting" />
            <List items={data.items.map((r) => ({ key: r.id, left: r.applicant.full_name, right: `${r.working_days} days` }))} />
          </>
        )}
      </QueryState>
    </WidgetCard>
  );
}

export const PendingReviewsWidget = () => <QueueCount title="Pending reviews" to="/leave/department" stage="review" />;
export const PendingRecommendationsWidget = () => <QueueCount title="Awaiting recommendation" to="/leave/recommendations" stage="recommendation" />;
export const PendingApprovalsWidget = () => <QueueCount title="Awaiting approval" to="/leave/approvals" stage="approval" />;

// ---- HR ----
export function OnboardingWidget() {
  const query = useOnboardingBatches();
  return (
    <WidgetCard title="Recent onboarding uploads" to="/staff/onboarding">
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No uploads yet">
        {(batches) => <List items={batches.slice(0, 5).map((b) => ({ key: b.id, left: b.original_filename, right: <StatusBadge status={b.status} /> }))} />}
      </QueryState>
    </WidgetCard>
  );
}

export function OrganisationWidget() {
  const departments = useDepartments();
  const units = useUnits();
  return (
    <WidgetCard title="Organisation" to="/staff/departments">
      <QueryState query={departments}>{(d) => <Figure value={d.length} label="departments" />}</QueryState>
      <QueryState query={units}>{(u) => <Figure value={u.length} label="units" />}</QueryState>
    </WidgetCard>
  );
}

// ---- Finance ----
// Counts use the list's `total`, so they stay correct across pages.
function BatchCount({ title, status }: { title: string; status: string }) {
  const query = useBatches({ status, page: 1, page_size: 1 });
  return (
    <WidgetCard title={title}>
      <QueryState query={query}>{(d) => <Figure value={d.total} label="batches" />}</QueryState>
    </WidgetCard>
  );
}

export const AwaitingApprovalWidget = () => <BatchCount title="Pending approval" status="PENDING_APPROVAL" />;
export const FailedBatchesWidget = () => <BatchCount title="Failed processing" status="PROCESSING_FAILED" />;
export const PublishedBatchesWidget = () => <BatchCount title="Published" status="PUBLISHED" />;

export function RecentBatchesWidget() {
  const query = useBatches({ page: 1, page_size: 6 });
  return (
    <WidgetCard title="Recent payroll batches" to="/payslips/batches">
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No batches yet">
        {(data) => (
          <List items={data.items.map((b) => ({
            key: b.id,
            left: (
              <Link className="hover:underline" to={`/payslips/batches/${b.id}`}>
                {periodLabel(b.payroll_year, b.payroll_month)}
                <span className="text-muted-foreground"> · {b.staff_matched} matched, {b.unmatched + b.upload_failed + b.pages_unassigned} to fix</span>
              </Link>
            ),
            right: <StatusBadge status={b.status} />,
          }))} />
        )}
      </QueryState>
    </WidgetCard>
  );
}

// ---- Administration ----
export function RolesWidget() {
  const query = useRoles();
  return (
    <WidgetCard title="Roles" to="/admin/roles">
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No roles">
        {(roles) => <List items={roles.map((r) => ({ key: r.id, left: r.name, right: `${r.permissions.length} permissions` }))} />}
      </QueryState>
    </WidgetCard>
  );
}
