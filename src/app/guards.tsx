import { useEffect } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { setSessionExpiredHandler } from "@/api/api";
import { ErrorState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { errorStatus, isNetworkError } from "@/lib/errors";
import { useMe } from "@/modules/auth/useAuth";

const Spinner = () => (
  <div className="flex h-screen items-center justify-center" role="status" aria-label="Loading">
    <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
  </div>
);

/** Root route: sends the user to sign in when the refresh cookie is dead. */
export function SessionBoundary() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  useEffect(
    () =>
      setSessionExpiredHandler(() => {
        if (location.pathname.startsWith("/auth")) return;
        navigate("/auth/login", { replace: true, state: { from: location.pathname + location.search } });
        queryClient.clear();
      }),
    [navigate, location, queryClient],
  );
  return <Outlet />;
}

/** "Who are you?" Redirects only on a definite 401, never while loading. */
export function ProtectedRoute() {
  const { data: user, error, refetch } = useMe();
  const location = useLocation();
  const from = location.pathname + location.search;

  if (errorStatus(error) === 401 || isNetworkError(error)) {
    return <Navigate to="/auth/login" replace state={{ from }} />;
  }
  if (!user) {
    if (!error) return <Spinner />;
    return (
      <div className="mx-auto max-w-md p-8">
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  }
  if (user.must_change_password && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}

export function Forbidden() {
  return (
    <div className="grid justify-items-center gap-3 py-16 text-center">
      <p className="text-muted-foreground text-sm font-medium">403</p>
      <h1 className="text-xl font-semibold">You do not have access to this page</h1>
      <Button asChild variant="outline"><Link to="/dashboard/staff">Back to Staff Dashboard</Link></Button>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="grid justify-items-center gap-3 py-16 text-center">
      <p className="text-muted-foreground text-sm font-medium">404</p>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Button asChild variant="outline"><Link to="/dashboard/staff">Back to Staff Dashboard</Link></Button>
    </div>
  );
}
