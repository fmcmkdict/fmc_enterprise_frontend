import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/modules/auth/useAuth";
import { listPermissions, listRoles } from "./api";

export const adminKeys = { all: ["admin"] as const, roles: ["admin", "roles"] as const, permissions: ["admin", "permissions"] as const };

export function useRoles() {
  return useQuery({ queryKey: adminKeys.roles, queryFn: listRoles });
}

export const usePermissions = () => useQuery({ queryKey: adminKeys.permissions, queryFn: listPermissions });

export function useRefreshAccess() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      queryClient.invalidateQueries({ queryKey: authKeys.me }),
    ]);
}
