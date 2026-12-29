import { getNextTaskId } from "@/common/utils/nextTask";
import { queryClient } from "@/common/lib/queryClient";
import { HOME_QUERY_KEYS } from "@/features/home/constants/queryKeys";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import type { ReviewTab } from "@/features/review/types";
import axios from "axios";
import { useState } from "react";
import toast from "@/common/lib/toast";

const FALLBACK_MESSAGE =
  "요청을 처리하지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.";

interface UseReviewProcessParams {
  id: number;
  /** 보고 있던 탭 — 「전체」에서 처리하면 「전체」에 머문다 */
  tab: ReviewTab;
  /** 화면 순서대로의 대기 신청 */
  pendingIds: Array<number>;
  removePending: (id: number) => Promise<void>;
  navigation: ReturnType<typeof useReviewNavigation>;
  /** 처리 뒤 새로 읽을 쿼리 키(목록 · 상세) */
  queryKeys: Array<string>;
  /** 다른 사람이 먼저 처리했을 때 서버가 주는 코드 */
  staleCodes: Array<string>;
  staleMessage: string;
  /** 왜 처리할 수 없는지 다시 읽어야 알 수 있을 때. 읽지 못하면 staleMessage를 쓴다 */
  getStaleMessage?: () => Promise<string>;
  /** 승인 · 반려 창을 닫는다 */
  onSettled: () => void;
}

/**
 * 승인 · 반려 한 건 — 끝나면 목록으로 돌아가지 않고 다음 처리할 신청을 바로 연다.
 * API 호출은 `suppressErrorToast`로 부르고 실패 알림은 여기서 한 번만 띄운다.
 */
export function useReviewProcess(params: UseReviewProcessParams) {
  const {
    id,
    tab,
    pendingIds,
    removePending,
    navigation,
    queryKeys,
    staleCodes,
    staleMessage,
    getStaleMessage,
    onSettled,
  } = params;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refresh = () => {
    for (const key of [...queryKeys, HOME_QUERY_KEYS.BADGES]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const process = async (
    action: () => Promise<unknown>,
    successMessage: string
  ) => {
    if (isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    try {
      await action();
    } catch (error) {
      const body = axios.isAxiosError<{ code?: string; message?: string }>(
        error
      )
        ? error.response?.data
        : undefined;
      if (body?.code && staleCodes.includes(body.code)) {
        toast.error(
          (await getStaleMessage?.().catch(() => null)) ?? staleMessage
        );
        onSettled();
        refresh();
      } else {
        toast.error(body?.message ?? FALLBACK_MESSAGE);
      }
      setIsSubmitting(false);
      return;
    }

    toast.success(successMessage, {
      // 방금 처리한 신청을 다시 연다. 탭은 그 신청의 상태를 따라간다
      action: {
        label: "보기",
        onClick: () =>
          navigation.go(id, { status: "", keyword: "", requester: "" }),
      },
    });
    const nextId = getNextTaskId(pendingIds, id);
    await removePending(id);
    onSettled();
    setIsSubmitting(false);
    if (nextId === null) {
      // 남은 대기 신청이 없다(검색하거나 나눠 보는 중이었다면 풀고 남은 신청을 연다)
      navigation.go(null, { status: "PENDING", keyword: "", requester: "" });
    } else {
      navigation.go(nextId, { status: tab });
    }
    refresh();
  };

  return { isSubmitting, process };
}
