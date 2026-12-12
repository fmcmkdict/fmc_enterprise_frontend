import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable, Pagination } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { formatDate, titleCase } from "@/lib/format";
import { listAuditLog } from "../api";

export default function AuditLog() {
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ["admin", "audit", page], queryFn: () => listAuditLog(page) });
  return (
    <>
      <PageHeader title="Audit Log" />
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="No audit entries">
        {(data) => (
          <>
            <DataTable rows={data.items} rowKey={(e) => e.id} columns={[
              { header: "When", cell: (e) => formatDate(e.created_at) },
              { header: "Who", cell: (e) => e.actor_label },
              { header: "Action", cell: (e) => titleCase(e.action) },
              { header: "Target", cell: (e) => e.target },
              { header: "IP", cell: (e) => e.ip ?? "—" },
            ]} />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
