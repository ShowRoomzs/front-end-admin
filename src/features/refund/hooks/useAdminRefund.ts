import { objectParticle } from "@/common/utils/particle";
import toast from "@/common/lib/toast";
import { apiInstance } from "@/common/lib/apiInstance";
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { formatWon } from "@/features/order/utils/format";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { adminRefundService } from "@/features/refund/services/adminRefundService";
import type {
  RefundAccountReason,
  RefundFilterQuery,
  RefundListQuery,
  RefundManualCompleteRequest,
  RefundTransferCompleteRequest,
} from "@/features/refund/types";
import { fetchConsumerRefunds } from "@/features/refund/utils/consumerRefunds";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export function useGetRefundList(query: RefundListQuery, enabled = true) {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.LIST, query],
    queryFn: () => adminRefundService.getList(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 묶음별 건수 — 목록과 같은 조건으로 센다 */
export function useGetRefundSummary(query: RefundFilterQuery) {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.SUMMARY, query],
    queryFn: () => adminRefundService.getSummary(query),
    placeholderData: keepPreviousData,
  });
}

/** 소비자 상세에서 넘어왔을 때 — 그 소비자의 환불 전부 */
export function useGetConsumerRefunds(userId: string) {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.LIST, "consumer", userId],
    queryFn: () => fetchConsumerRefunds(Number(userId)),
    enabled: userId !== "",
  });
}

export function useGetRefundDetail(refundTaskId: number | null) {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.DETAIL, refundTaskId],
    queryFn: () => adminRefundService.getDetail(refundTaskId as number),
    enabled: refundTaskId !== null,
    retry: false,
    // 돈이 나가기 직전의 화면이라 캐시를 믿지 않는다 — 열 때마다 새로 읽는다
    gcTime: 0,
  });
}

/** `GET /v1/common/banks` — 금융결제원 표준 코드 */
export function useBanks(enabled: boolean) {
  return useQuery({
    queryKey: [REFUND_QUERY_KEYS.BANKS],
    queryFn: async () => {
      const { data } =
        await apiInstance.get<Array<{ code: string; name: string }>>(
          "/common/banks"
        );
      return data;
    },
    staleTime: 60 * 60_000,
    enabled,
  });
}

/** 환불이 바뀌면 주문 · 반품·교환 · 정산 상세도 바뀐다 */
const STALE_KEYS = [
  REFUND_QUERY_KEYS.LIST,
  REFUND_QUERY_KEYS.SUMMARY,
  REFUND_QUERY_KEYS.DETAIL,
  ORDER_QUERY_KEYS.LIST,
  ORDER_QUERY_KEYS.DETAIL,
  ...Object.values(ADMIN_CLAIM_QUERY_KEYS),
  SETTLEMENT_QUERY_KEYS.DETAIL,
];

/*
  낙관적 갱신을 쓰지 않는다 — 돈이 움직이는 일이라 서버가 정한 상태만 믿는다.
  실패(409 등)해도 상태가 바뀌었을 수 있어 다시 읽는다. 서버 오류 문장은 공용 알림이 띄운다.
  결과 알림은 그 사이 화면을 떠나도 보이게 여기서 띄운다.
*/
function useSettle() {
  const queryClient = useQueryClient();
  return () => {
    STALE_KEYS.forEach((key) => {
      queryClient.invalidateQueries({ queryKey: [key] });
    });
  };
}

interface Target {
  refundTaskId: number;
  /** 알림에 적을 환불번호 */
  refundNo: string;
}

/** 환불하기 · 다시 보내기 — 서버도 `POST /execute` 하나다 */
export function useExecuteRefund() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: Target) => adminRefundService.execute(v.refundTaskId),
    onSuccess: ({ outcome, refund }, { refundNo }) => {
      switch (outcome) {
        case "DONE":
          toast.success(
            `${refundNo} ${formatWon(refund.amount)}을 환불했습니다.`
          );
          break;
        case "FAILED":
          toast.error(
            `${refundNo}${objectParticle(refundNo)} 환불하지 못했습니다. ${refund.lastError ?? "PG가 거절했습니다."}`
          );
          break;
        case "UNKNOWN":
          toast.info(
            `${refundNo}의 PG 결과를 확인하고 있습니다. 「기다리는 중」에서 볼 수 있습니다.`
          );
          break;
        case "SKIPPED":
          toast.info(
            "같은 결제의 다른 환불이 처리 중입니다. 잠시 뒤 다시 시도해 주세요."
          );
          break;
      }
    },
    onSettled: settle,
  });
}

/** 송금 완료 처리 — 돈은 운영자가 은행에서 보냈다. 이 요청은 기록만 남긴다 */
export function useCompleteTransfer() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: Target & { body: RefundTransferCompleteRequest }) =>
      adminRefundService.completeTransfer(v.refundTaskId, v.body),
    onSuccess: (_, { refundNo }) => {
      toast.success(
        `${refundNo}${objectParticle(refundNo)} 송금 완료로 적었습니다.`
      );
    },
    onSettled: settle,
  });
}

/** 계좌 다시 요청 — 소비자에게 알림이 간다 */
export function useRequestAccount() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: Target & { reason: RefundAccountReason }) =>
      adminRefundService.requestAccount(v.refundTaskId, v.reason),
    onSuccess: (_, { refundNo }) => {
      toast.success(`${refundNo} 소비자에게 환불계좌를 다시 요청했습니다.`);
    },
    onSettled: settle,
  });
}

/** 환불 거절 — 돈은 나가지 않는다 */
export function useVoidRefund() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: Target & { reason: string }) =>
      adminRefundService.voidRefund(v.refundTaskId, { reason: v.reason }),
    onSuccess: (_, { refundNo }) => {
      toast.success(`${refundNo}${objectParticle(refundNo)} 거절했습니다.`);
    },
    onSettled: settle,
  });
}

/** 환불 완료 처리 — PG에서 이미 환불한 것을 완료로 적는다 */
export function useManualComplete() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: Target & { body: RefundManualCompleteRequest }) =>
      adminRefundService.manualComplete(v.refundTaskId, v.body),
    onSuccess: (_, { refundNo }) => {
      toast.success(
        `${refundNo}${objectParticle(refundNo)} 환불 완료로 적었습니다.`
      );
    },
    onSettled: settle,
  });
}
