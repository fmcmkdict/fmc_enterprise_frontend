import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { errorStatus } from "./errors";

// The axios layer already refreshes and replays on 401. If a 4xx still reaches
// React Query, retrying cannot help (dead session, forbidden, bad input).
function shouldRetryQuery(failureCount: number, error: unknown) {
  const status = errorStatus(error);
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

// A 403 usually means roles or permissions changed: reload the profile so the
// navigation matches what the server now allows.
function refreshProfileOnForbidden(error: unknown, key?: readonly unknown[]) {
  if (errorStatus(error) === 403 && key?.[0] !== "auth") {
    queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
  }
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => refreshProfileOnForbidden(error, query.queryKey),
  }),
  mutationCache: new MutationCache({
    onError: (error) => refreshProfileOnForbidden(error),
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false,
    },
    mutations: {
      // Mutations are not guaranteed idempotent; never auto-retry them.
      retry: false,
    },
  },
});
