import { getNextTaskId } from "@/common/utils/nextTask";
import {
  REFUND_LIST_PATH,
  refundDetailPath,
} from "@/features/refund/constants/params";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { fetchActiveRefunds } from "@/features/refund/utils/activeRefunds";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

const POLL_MS = 60_000;

/** 처리할 일 · 기다리는 중 — 처리할 일의 수가 왼쪽 메뉴 숫자다 */
export function useActiveRefunds(userId = "") {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.ACTIVE, userId],
    queryFn: () => fetchActiveRefunds(userId ? Number(userId) : undefined),
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

/** 처리한 뒤 다음 할 일을 연다 — 남은 일이 없으면 처리할 일 목록으로 */
export function useNextRefundTask() {
  const navigate = useNavigate();
  const { data } = useActiveRefunds();
  return (refundTaskId: number) => {
    const next = getNextTaskId(
      (data?.tasks ?? []).map((item) => item.refundTaskId),
      refundTaskId
    );
    navigate(next === null ? REFUND_LIST_PATH : refundDetailPath(next));
  };
}
