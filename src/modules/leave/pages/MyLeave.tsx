import { useState } from "react";
import { Link } from "react-router-dom";
import { Pagination } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { useMyRequests } from "../hooks";
import { RequestTable } from "../RequestTable";

export default function MyLeave() {
  const [page, setPage] = useState(1);
  const query = useMyRequests({ page, page_size: 15 });
  return (
    <>
      <PageHeader title="My Leave Applications" actions={<Button asChild><Link to="/leave/apply">Apply for leave</Link></Button>} />
      <QueryState query={query} isEmpty={(d) => !d.items.length} empty="You have not applied for leave yet">
        {(data) => (
          <>
            <RequestTable rows={data.items} />
            <Pagination page={data.page} pageSize={data.page_size} total={data.total} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
