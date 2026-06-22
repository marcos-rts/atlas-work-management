import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/integrations/api/auth";

export function useAuth() {
  const { data, isLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  return { session: data ? { user: data } : null, user: data ?? null, loading: isLoading };
}
