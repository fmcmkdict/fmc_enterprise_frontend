import type { ReactNode } from "react";
import { Inbox, PlugZap, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage, errorStatus } from "@/lib/errors";

function Message({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center">
      <span className="text-muted-foreground">{icon}</span>
      <p className="font-medium">{title}</p>
      {children && <div className="text-muted-foreground max-w-md text-sm">{children}</div>}
    </div>
  );
}

export const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => (
  <Message icon={<Inbox className="size-6" />} title={title}>{children}</Message>
);

export const LoadingState = () => (
  <div className="space-y-2" role="status" aria-label="Loading">
    <Skeleton className="h-8 w-full" />
    <Skeleton className="h-8 w-full" />
    <Skeleton className="h-8 w-2/3" />
  </div>
);

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  // 404/405 on a collection means the server has not implemented it yet.
  if (errorStatus(error) === 404 || errorStatus(error) === 405) {
    return (
      <Message icon={<PlugZap className="size-6" />} title="Not available on the server yet">
        This screen is ready and will work once the API provides its endpoint.
      </Message>
    );
  }
  return (
    <Message icon={<TriangleAlert className="size-6" />} title="Could not load this">
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Message>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  isPending: boolean;
  refetch: () => unknown;
}

/** One place for loading, error and empty handling. */
export function QueryState<T>({
  query,
  isEmpty,
  empty,
  children,
}: {
  query: QueryLike<T>;
  isEmpty?: (data: T) => boolean;
  empty?: string;
  children: (data: T) => ReactNode;
}) {
  if (query.data === undefined) {
    return query.isPending ? <LoadingState /> : <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }
  if (isEmpty?.(query.data)) return <EmptyState title={empty ?? "Nothing here yet"} />;
  return <>{children(query.data)}</>;
}
