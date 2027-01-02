import { useGetBrandMemberDetail } from "@/features/brandMember/hooks/useBrandMember";
import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";
import { REFUND_QUERY_KEYS } from "@/features/refund/constants/queryKeys";
import { adminRefundService } from "@/features/refund/services/adminRefundService";
import type { SettlementDetail } from "@/features/settlement/types";
import { isBeforeConfirm } from "@/features/settlement/utils/view";
import { useQuery } from "@tanstack/react-query";

/**
 * 정산 상세가 주지 않는 두 사람의 지금 계좌 · 탈퇴 여부를 회원 상세에서 읽는다.
 * 필요한 때만 부른다 — 확정하기 전의 계좌, 지급한 계좌가 없는 브랜드, 지급에 실패한 인플루언서.
 */
export function useSettlementParties(detail: SettlementDetail) {
  const { overview, payouts, status } = detail;
  const isBefore = isBeforeConfirm(status);
  const brandPayout = payouts?.rows.find((row) => row.payee === "BRAND");
  const isCreatorFailed = payouts?.rows.some(
    (row) => row.payee === "CREATOR" && row.status === "FAILED"
  );
  const { data: brand } = useGetBrandMemberDetail(
    isBefore || (brandPayout && !brandPayout.accountNumber)
      ? overview.marketId
      : null
  );
  const { data: creator } = useGetInfluencerMemberDetail(
    isBefore || isCreatorFailed ? overview.creatorId : null
  );
  const creatorAccount = creator?.settlementAccount;
  return {
    /** 은행과 가린 번호 */
    brandAccount: joinAccount(
      brand?.settlementInfo?.bankName,
      brand?.settlementInfo?.maskedAccountNumber
    ),
    creatorAccount: joinAccount(
      creatorAccount?.bankName,
      creatorAccount?.accountNumber
    ),
    isBrandWithdrawn:
      brand?.memberStatus === "WITHDRAWN",
    /** 인플루언서가 정산 계좌를 마지막으로 바꾼 때 */
    creatorAccountChangedAt: creatorAccount?.lastChange?.changedAt ?? null,
    creatorBankName: creatorAccount?.bankName ?? null,
  };
}

function joinAccount(bankName?: string | null, number?: string | null) {
  return number ? [bankName, number].filter(Boolean).join(" ") : null;
}

/** 금액을 다시 계산하게 한 환불 — 이력은 환불번호만 주어 환불 목록에서 금액과 주문번호를 찾는다 */
export function useRecalculatedRefund(detail: SettlementDetail) {
  const cause = detail.history
    .find((row) => row.eventType === "RECALCULATED")
    ?.detail?.split(" · ")[0];
  const refundNo = cause?.startsWith("RFD-") ? cause : null;
  const query = { view: "ALL" as const, q: refundNo ?? "", page: 1, size: 1 };
  const { data } = useQuery({
    queryKey: [REFUND_QUERY_KEYS.LIST, query],
    queryFn: () => adminRefundService.getList(query),
    enabled: refundNo !== null,
  });
  return data?.content.find((row) => row.refundNo === refundNo) ?? null;
}
