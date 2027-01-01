import { getNextTaskId } from "@/common/utils/nextTask";
import {
  REFUND_LIST_PATH,
  refundDetailPath,
} from "@/features/refund/constants/params";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { useGetRefundList } from "@/features/refund/hooks/useAdminRefund";
import { adminRefundService } from "@/features/refund/services/adminRefundService";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

const POLL_MS = 60_000;

/** 처리할 일의 수 — 왼쪽 메뉴 숫자 */
export function useRefundTaskCount() {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.SUMMARY, {}],
    queryFn: () => adminRefundService.getSummary(),
    select: ({ todoCount }) => todoCount,
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

/** 처리한 뒤 다음 할 일을 연다 — 남은 일이 없으면 처리할 일 목록으로 */
export function useNextRefundTask() {
  const navigate = useNavigate();
  const { data } = useGetRefundList({ view: "TODO", page: 1, size: 100 });
  return (refundTaskId: number) => {
    const next = getNextTaskId(
      (data?.content ?? []).map((item) => item.refundTaskId),
      refundTaskId
    );
    navigate(next === null ? REFUND_LIST_PATH : refundDetailPath(next));
  };
}
