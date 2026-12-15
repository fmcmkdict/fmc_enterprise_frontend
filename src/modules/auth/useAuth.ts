import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { isNetworkError } from "@/lib/errors";
import { fetchMe, logout as logoutRequest } from "./api";

export const authKeys = { me: ["auth", "me"] as const };

export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    retry: (failureCount, error) => !isNetworkError(error) && failureCount < 1,
    staleTime: 60_000,
    // Role and permission changes show up when the user returns to the tab.
    refetchOnWindowFocus: true,
  });
}

export function useUser() {
  const { data } = useMe();
  return { user: data ?? null };
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    try {
      await logoutRequest();
    } catch (error) {
      console.error("Failed to log out:", error);
    }
    navigate("/auth/login", { replace: true });
    // Nothing fetched for this user may be shown to the next one.
    queryClient.clear();
  };
}
