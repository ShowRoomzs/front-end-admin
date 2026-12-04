import { adminMeService } from "@/common/services/adminMeService";
import { useQuery } from "@tanstack/react-query";

export const ADMIN_ME_QUERY_KEY = "admin-me";

/** 로그인한 운영자 — 세션 동안 바뀌지 않는다. 로그인할 때 캐시를 지워(LoginPage) 계정이 바뀌면 새로 받는다 */
export function useAdminMe() {
  return useQuery({
    queryKey: [ADMIN_ME_QUERY_KEY],
    queryFn: adminMeService.get,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
}
