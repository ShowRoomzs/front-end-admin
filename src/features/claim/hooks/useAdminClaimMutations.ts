import toast from "@/common/lib/toast";
import { fileService } from "@/common/services/fileService";
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import type { ClaimRejectReason } from "@/features/claim/types";
import { INQUIRY_DETAIL_QUERY_KEY } from "@/features/inquiry/constants/queryKey";
import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { formatWon } from "@/features/order/utils/format";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** 환불 대기로 넘어가면 반품·교환 · 환불 · 주문 화면이 모두 바뀐다 */
const STALE_KEYS = [
  ...Object.values(ADMIN_CLAIM_QUERY_KEYS),
  ...Object.values(REFUND_QUERY_KEYS),
  ORDER_QUERY_KEYS.TASKS,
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

/** 탈퇴한 브랜드의 검수 통과 */
export function usePassInspection() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: { claimId: number; claimNumber: string }) =>
      adminClaimService.passInspection(v.claimId),
    onSuccess: (_, { claimNumber }) => {
      toast.success(`${claimNumber}의 검수를 통과로 처리했습니다.`);
    },
    onSettled: settle,
  });
}

/** 탈퇴한 브랜드의 검수 반려 — 사진을 먼저 올리고 그 주소를 보낸다 */
export function useRejectInspection() {
  const settle = useSettle();
  return useMutation({
    mutationFn: async (v: {
      claimId: number;
      claimNumber: string;
      reasonCode: ClaimRejectReason;
      message: string;
      photos: Array<File>;
    }) => {
      const uploaded = await toast.promise(
        Promise.all(
          v.photos.map((photo) => fileService.upload(photo, "CLAIM"))
        ),
        { loading: `사진 ${v.photos.length}장을 올리고 있습니다.` }
      );
      await adminClaimService.rejectInspection(v.claimId, {
        reasonCode: v.reasonCode,
        // 칸을 하나로 두어 소비자에게 보낸 글을 기록으로도 남긴다
        detail: v.message,
        consumerMessage: v.message,
        evidenceImageUrls: uploaded.map(({ imageUrl }) => imageUrl),
      });
    },
    onSuccess: (_, { claimNumber }) => {
      toast.success(`${claimNumber}의 검수를 반려로 처리했습니다.`);
    },
    onSettled: settle,
  });
}

/** 이의 받아들이기 — 판정 사유가 소비자가 낸 1:1 문의의 답변이 된다 */
export function useAcceptDispute() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: { claimId: number; reason: string }) =>
      adminClaimService.acceptDispute(v.claimId, { detail: v.reason }),
    onSuccess: ({ amount }) => {
      toast.success(
        `이의를 받아들였습니다. ${formatWon(amount)}이 환불 대기로 넘어갔습니다.`
      );
    },
    onSettled: settle,
  });
}

/** 반려 유지 — 판정 사유가 소비자 문의의 답변이 되고 멈춘 기한이 다시 흐른다 */
export function useKeepDispute() {
  const settle = useSettle();
  return useMutation({
    mutationFn: (v: {
      claimId: number;
      claimNumber: string;
      reason: string;
      isFreight: boolean;
    }) => adminClaimService.keepDispute(v.claimId, { reason: v.reason }),
    onSuccess: (_, { claimNumber, isFreight }) => {
      toast.success(
        `${claimNumber}의 ${isFreight ? "바뀐 사유를" : "반려를"} 유지하고 문의에 답변했습니다.`
      );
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
