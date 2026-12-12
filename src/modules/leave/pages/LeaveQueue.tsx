import { useState } from "react";
import { Pagination } from "@/components/shared/DataTable";
import { NativeSelect } from "@/components/shared/Field";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { titleCase } from "@/lib/format";
import { useLeaveQueue } from "../hooks";
import { RequestTable } from "../RequestTable";
import type { QueueStage } from "../types";

const STATUSES = ["PENDING_REVIEW", "PENDING_RECOMMENDATION", "PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED"];

/** One screen for department review, recommendation, approval and HR records. */
export default function LeaveQueue({ title, description, stage }: { title: string; description: string; stage?: QueueStage }) {
  const [filters, setFilters] = useState<{ status?: string; page: number }>({ page: 1 });
  const query = useLeaveQueue({ stage, ...filters, page_size: 15 });
  return (
    <>
      <PageHeader title={title} description={description} />
      {!stage && (
        <NativeSelect aria-label="Status" className="self-start" value={filters.status ?? ""}
          onChange={(e) => setFilters({ status: e.target.value || undefined, page: 1 })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </NativeSelect>
      )}
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No requests here">
        {(data) => (
          <>
            <RequestTable rows={data.items} showApplicant />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </QueryState>
    </>
  );
}
