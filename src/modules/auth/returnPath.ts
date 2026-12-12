export const HOME_PATH = "/dashboard/staff";

/** Accepts in-app paths only, so a crafted link cannot send users elsewhere. */
export function safeReturnPath(from: unknown): string {
  if (typeof from !== "string") return HOME_PATH;
  if (!from.startsWith("/") || from.startsWith("//") || from.includes("\\")) return HOME_PATH;
  if (from.startsWith("/auth")) return HOME_PATH;
  return from;
}
