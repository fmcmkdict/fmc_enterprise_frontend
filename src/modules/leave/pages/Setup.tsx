import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/States";
import { useHolidays } from "../useHoliday";
import { useLeaveTypes } from "../useLeaveType";
import Holidays from "./Holidays";
import LeaveTypes from "./LeaveTypes";

// Show a clear notice, not an empty table, while the API lacks these endpoints.
export function LeaveTypesPage() {
  const query = useLeaveTypes();
  if (query.data) return <LeaveTypes />;
  return (
    <>
      <PageHeader title="Leave Types" />
      <QueryState query={query}>{() => null}</QueryState>
    </>
  );
}

export function HolidaysPage() {
  const query = useHolidays();
  if (query.data) return <Holidays />;
  return (
    <>
      <PageHeader title="Holidays" />
      <QueryState query={query}>{() => null}</QueryState>
    </>
  );
}
