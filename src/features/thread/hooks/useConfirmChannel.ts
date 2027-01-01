import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { adminThreadService } from "@/features/thread/services/adminThreadService";
import type { ChannelInfo } from "@/features/thread/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * [확인 완료] · [확인 취소] — 답하지 않아도 되는 글을 「답할 것」에서 뺀다.
 * 누르는 사이에 온 글은 「답할 것」에 남도록 본 데까지의 번호를 함께 보낸다.
 */
export function useConfirmChannel(threadId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: { isConfirmed: boolean; lastMessageId: number }) =>
      request.isConfirmed
        ? adminThreadService.cancelConfirm(threadId)
        : adminThreadService.confirm(threadId, request.lastMessageId),
    onSuccess: (awaiting) =>
      queryClient.setQueryData<ChannelInfo>(
        [ADMIN_THREAD_QUERY_KEYS.INFO, threadId],
        (info) => info && { ...info, awaiting }
      ),
    // 그새 새 글이 왔으면 서버가 거절한다 — 지금 상태를 다시 읽는다
    onSettled: () =>
      Promise.all(
        [
          [ADMIN_THREAD_QUERY_KEYS.INFO, threadId],
          [ADMIN_THREAD_QUERY_KEYS.MESSAGES, threadId],
          [ADMIN_THREAD_QUERY_KEYS.LIST],
          [ADMIN_THREAD_QUERY_KEYS.SUMMARY],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      ),
  });
}
