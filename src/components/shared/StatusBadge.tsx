import { titleCase } from "@/lib/format";
import { cn } from "@/lib/utils";

const GOOD = ["PUBLISHED", "APPROVED", "COMPLETED", "STORED", "ACTIVE", "SUCCESS", "ACTIVATED", "SETUP_COMPLETE"];
const BAD = ["REJECTED", "PROCESSING_FAILED", "UPLOAD_FAILED", "FAILED", "UNMATCHED", "DUPLICATE", "INACTIVE", "EXPIRED", "PASSWORD_EXPIRED"];
const WAITING = ["PENDING", "PENDING_APPROVAL", "PENDING_REPLACEMENT", "PENDING_REVIEW", "PENDING_RECOMMENDATION", "PROCESSING", "UPLOADED", "PASSWORD_CHANGE_REQUIRED"];

export function StatusBadge({ status }: { status: string }) {
  const key = status.toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        GOOD.includes(key) && "border-emerald-200 bg-emerald-50 text-emerald-800",
        BAD.includes(key) && "border-red-200 bg-red-50 text-red-800",
        WAITING.includes(key) && "border-amber-200 bg-amber-50 text-amber-800",
      )}
    >
      {titleCase(status)}
    </span>
  );
}
