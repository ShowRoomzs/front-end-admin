import toast from "@/common/lib/toast";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { adminThreadService } from "@/features/thread/services/adminThreadService";
import type { ThreadViewReason } from "@/features/thread/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

/**
 * 브랜드와 인플루언서의 스레드 열람 — 사유를 고르면 서버가 정한 시간 동안만 열린다.
 * 시간이 지나면 화면도 닫고, 다시 보려면 사유를 다시 고른다.
 */
export function useViewSession(
  threadId: number | null,
  /** 본 기록을 보이는 화면의 스레드(이슈) — 비우면 이 스레드 */
  infoThreadId: number | null = threadId
) {
  const queryClient = useQueryClient();
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const isOpen = expiresAt !== null;

  const { mutate, isPending } = useMutation({
    mutationFn: (reason: ThreadViewReason) =>
      adminThreadService.openView(threadId as number, reason),
    onSuccess: (session) => {
      setExpiresAt(session.expiresAt);
      void queryClient.invalidateQueries({
        queryKey: [ADMIN_THREAD_QUERY_KEYS.INFO, infoThreadId],
      });
      void queryClient.invalidateQueries({
        queryKey: [ADMIN_THREAD_QUERY_KEYS.PAIRS, ""],
      });
    },
  });

  // 닫은 뒤에는 받아 둔 대화도 남기지 않는다
  const forget = useCallback(() => {
    setExpiresAt(null);
    queryClient.removeQueries({
      queryKey: [ADMIN_THREAD_QUERY_KEYS.MESSAGES, threadId],
    });
  }, [queryClient, threadId]);

  const close = () => {
    forget();
    if (threadId !== null) {
      adminThreadService.closeView(threadId).catch(() => undefined);
    }
  };

  useEffect(() => {
    if (!expiresAt) return;
    const left = parseServerDateTime(expiresAt).valueOf() - Date.now();
    const timer = setTimeout(
      () => {
        forget();
        toast.info("열람 시간이 지나 스레드를 닫았습니다.");
      },
      Math.max(0, left)
    );
    return () => clearTimeout(timer);
  }, [expiresAt, forget]);

  return { isOpen, isOpening: isPending, open: mutate, close };
}
