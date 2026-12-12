import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { BalanceCards } from "../BalanceCards";
import { useMyBalances } from "../hooks";

export default function LeaveBalancePage() {
  const query = useMyBalances();
  return (
    <>
      <PageHeader title="My Leave Balance" />
      <QueryState query={query} isEmpty={(d) => !d.length} empty="No leave balance has been set for you">
        {(balances) => <BalanceCards balances={balances} />}
      </QueryState>
    </>
  );
}
