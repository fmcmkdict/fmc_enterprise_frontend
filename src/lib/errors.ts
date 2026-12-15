import { isAxiosError } from "axios";

export function errorStatus(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined;
}

export function isNetworkError(error: unknown) {
  return isAxiosError(error) && !error.response;
}

/** FastAPI sends `detail` as a string or as a list of validation errors. */
export function errorMessage(error: unknown, fallback = "Something went wrong.") {
  if (!isAxiosError(error)) return error instanceof Error ? error.message : fallback;
  const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { msg?: string; loc?: (string | number)[] }) =>
        [d.loc?.at(-1), d.msg].filter(Boolean).join(": "),
      )
      .join("; ");
  }
  if (!error.response) return "Cannot reach the server.";
  return fallback;
}
