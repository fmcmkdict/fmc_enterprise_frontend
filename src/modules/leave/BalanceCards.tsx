import { Card, CardContent } from "@/components/ui/card";
import type { LeaveBalance } from "./types";

export function BalanceCards({ balances }: { balances: LeaveBalance[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {balances.map((b) => (
        <Card key={b.leave_type_id} className="py-4">
          <CardContent className="grid gap-1 px-4">
            <p className="text-sm font-medium">{b.leave_type_name}</p>
            <p className="text-3xl font-semibold">{b.remaining_days}<span className="text-muted-foreground text-sm font-normal"> of {b.entitled_days} days left</span></p>
            <p className="text-muted-foreground text-xs">{b.used_days} used · {b.pending_days} pending</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
