import { SUMMARY_POLL_INTERVAL } from "@/features/thread/constants/params";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { adminThreadService } from "@/features/thread/services/adminThreadService";
import { useQuery } from "@tanstack/react-query";

/**
 * 탭 숫자(`GET /admin/connections/summary`) — 운영팀이 읽지 않은 메시지 수. 「답할 것」 수는 서버 대기(AJ-50).
 *
 * 실시간 푸시가 없어 어드민 화면에 있는 동안 폴링한다(36 설계 0-2 · 3-2 「30~60초」).
 * 읽음 처리 뒤에는 `useMarkThreadRead`가 이 쿼리를 무효화해 바로 줄어든다.
 */
export function useGetThreadSummary() {
  return useQuery({
    queryKey: [ADMIN_THREAD_QUERY_KEYS.SUMMARY],
    queryFn: adminThreadService.getSummary,
    refetchInterval: SUMMARY_POLL_INTERVAL,
  });
}
