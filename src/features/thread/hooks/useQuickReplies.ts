import type { QuickReplyRequest } from "@/features/thread/broadcastTypes";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { broadcastService } from "@/features/thread/services/broadcastService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const QUERY_KEY = [ADMIN_THREAD_QUERY_KEYS.QUICK_REPLIES];

export function useQuickReplies() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: broadcastService.getQuickReplies,
  });
}

/** 다른 운영자가 먼저 지웠을 수 있어 실패해도 목록을 다시 읽는다 */
function useRefreshReplies() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
}

export function useSaveQuickReply() {
  const refresh = useRefreshReplies();
  return useMutation({
    mutationFn: (params: { id: number | null } & QuickReplyRequest) =>
      broadcastService.saveQuickReply(params.id, {
        name: params.name,
        content: params.content,
      }),
    onSettled: refresh,
  });
}

export function useDeleteQuickReply() {
  const refresh = useRefreshReplies();
  return useMutation({
    mutationFn: broadcastService.deleteQuickReply,
    onSettled: refresh,
  });
}
