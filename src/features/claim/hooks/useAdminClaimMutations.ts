import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import { INQUIRY_DETAIL_QUERY_KEY } from "@/features/inquiry/constants/queryKey";
import { inquiryService } from "@/features/inquiry/services/inquiryService";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { formatWon } from "@/features/order/utils/format";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** 환불 대기로 넘어가면 반품·교환 · 환불 · 주문 화면이 모두 바뀐다 */
const STALE_KEYS = [
  ...Object.values(ADMIN_CLAIM_QUERY_KEYS),
  ...Object.values(REFUND_QUERY_KEYS),
  ORDER_QUERY_KEYS.TASKS,
  ORDER_QUERY_KEYS.ISSUES,
  ORDER_QUERY_KEYS.DETAIL,
  INQUIRY_DETAIL_QUERY_KEY,
];

/*
  실패했을 때(그 사이 상태가 바뀐 409 등)도 다시 받아 화면을 서버의 지금 상태로 돌린다.
  서버 오류 문장은 공용 알림이 띄운다. 결과 알림은 화면을 떠나도 보이게 여기서 띄운다.
*/
function useSettle() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      STALE_KEYS.map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    );
}

/** 이의 받아들이기 — 판정 사유가 소비자가 낸 1:1 문의의 답변이 된다 */
export function useAcceptDispute() {
  const settle = useSettle();
  return useMutation({
    mutationFn: async (v: {
      claimId: number;
      reason: string;
      /** 여기서 답변할 이의 문의 — 이미 답변했거나 서버가 받아들이며 함께 답변하면 null */
      inquiryId: number | null;
    }) => {
      const result = await adminClaimService.acceptDispute(v.claimId, {
        detail: v.reason,
      });
      let isAnswered = true;
      if (v.inquiryId !== null) {
        try {
          await inquiryService.registerAnswer(v.inquiryId, {
            content: v.reason,
          });
        } catch (error) {
          // 그 사이 답변이 등록된 문의면 할 일이 없다
          isAnswered = getApiError(error).code === "INQUIRY_ALREADY_ANSWERED";
        }
      }
      return { ...result, isAnswered };
    },
    onSuccess: ({ amount, isAnswered }) => {
      toast.success(
        `이의를 받아들였습니다. ${formatWon(amount)}이 환불 대기로 넘어갔습니다.`
      );
      if (!isAnswered) {
        toast.error(
          "소비자 문의에 답변을 등록하지 못했습니다. 1:1 문의에서 답변해 주세요."
        );
      }
    },
    onSettled: settle,
  });
}

/** 반려 유지 — 판정 사유가 소비자 문의의 답변이 되고 멈춘 기한이 다시 흐른다 */
export function useKeepDispute() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: { claimId: number; claimNumber: string; reason: string }) =>
      adminClaimService.keepDispute(v.claimId, { reason: v.reason }),
    onSuccess: (_, { claimNumber }) => {
      toast.success(`${claimNumber}의 반려를 유지하고 문의에 답변했습니다.`);
    },
    onSettled: settle,
  });
}

/** 검수 무응답 — 운영자 환불로 환불 대기에 넣는다 */
export function useRefundUnanswered() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: { claimId: number; reason: string }) =>
      adminClaimService.refundUnanswered(v.claimId, { detail: v.reason }),
    onSuccess: ({ amount }) => {
      toast.success(`${formatWon(amount)}을 환불 대기에 넣었습니다.`);
    },
    onSettled: settle,
  });
}
