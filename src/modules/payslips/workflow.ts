import type { Principal } from "@/access/types";
import type { Batch } from "./types";

/**
 * Separation of duties: the uploader may not decide their own batch unless they
 * hold the explicit override. This is deliberately stricter than today's API,
 * which also lets payslip:manage and superusers through.
 */
export function isOwnUploadBlocked(user: (Principal & { id: number }) | null, batch: Pick<Batch, "uploaded_by_id">) {
  if (!user || batch.uploaded_by_id !== user.id) return false;
  return !user.permission_names.includes("payslip:approve_own");
}

/** Which workflow buttons make sense in each status. */
export const actionsFor = (status: string) => ({
  process: ["UPLOADED", "PROCESSING", "PROCESSING_FAILED"].includes(status),
  edit: ["PROCESSING_COMPLETED", "REJECTED"].includes(status),
  decide: status === "PENDING_APPROVAL",
  publish: status === "APPROVED",
  cancel: !["PUBLISHED", "ARCHIVED", "SUPERSEDED", "CANCELLED"].includes(status),
  archive: status === "PUBLISHED" || status === "SUPERSEDED",
  remove: ["CANCELLED", "PROCESSING_FAILED", "REJECTED"].includes(status),
});
