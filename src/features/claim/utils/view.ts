import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import type { ClaimDetail } from "@/features/claim/types";
import type { AmountRow } from "@/features/order/components/shared/detailParts";

const BEFORE_INSPECT = ["회수 대기", "회수 중", "검수"];
const STAGE_INDEX: Record<string, number> = {
  COLLECT_WAIT: 0,
  COLLECTING: 1,
  INSPECTION: 2,
  RESHIP: 3,
  REJECT_HOLD: 3,
};

/** 제목 줄 오른쪽 단계 */
export function claimSteps(detail: ClaimDetail) {
  const row = detail.claim.summary;
  const code = row.outcome?.code;
  if (code === "CANCELLED") {
    return { steps: ["회수 대기", "신청 취소"], current: 1, isClosed: true };
  }
  if (code === "REFUNDED" || code === "REFUND_PENDING") {
    return { steps: [...BEFORE_INSPECT, "환불"], current: 3 };
  }
  if (row.stage === "REJECT_HOLD" || code === "REJECTED") {
    const isClosed = code === "REJECTED";
    return {
      steps: [...BEFORE_INSPECT, "반려 보류", "반려 확정"],
      current: isClosed ? 4 : 3,
      isClosed,
    };
  }
  const steps =
    row.reshipReason === "REJECT_RETURN"
      ? [...BEFORE_INSPECT, "재발송", "반려 확정"]
      : row.type === "EXCHANGE"
        ? [...BEFORE_INSPECT, "재발송", "교환 완료"]
        : [...BEFORE_INSPECT, "환불"];
  const current =
    code === "EXCHANGED"
      ? 4
      : code === "RESHIPPING"
        ? 3
        : (STAGE_INDEX[row.stage] ?? 0);
  return { steps, current };
}

export type ClaimTaskKind = "DISPUTE" | "UNANSWERED";

/** 반려 유지 판정이 있고, 판정하면 소비자 문의에 답변까지 하는 서버인가(AH-25) */
export const canKeepRejection = ({ claim }: ClaimDetail) =>
  claim.summary.dispute != null &&
  claim.summary.dispute.decidedAt !== undefined;

/** 운영자가 지금 할 수 있는 처리 — 서버가 허용한 것만 */
export function claimTaskKind(detail: ClaimDetail): ClaimTaskKind | null {
  // 반려를 유지한 뒤에도 `canAcceptDispute`는 참이다 — 판정은 한 번뿐이라 다시 받지 않는다
  const isDecided = !!detail.claim.summary.dispute?.decidedAt;
  if (detail.canAcceptDispute && detail.dispute && !isDecided) return "DISPUTE";
  return detail.canRefundUnanswered ? "UNANSWERED" : null;
}

/** 「지금」의 제목 — 누구 차례인지 */
export function claimNowTitle(detail: ClaimDetail): string {
  const row = detail.claim.summary;
  if (detail.dispute && !detail.dispute.answered && row.outcome === null) {
    return "소비자 이의 판정";
  }
  if (detail.canRefundUnanswered) return "브랜드가 검수에 답하지 않음";
  if (row.outcome) return row.outcome.label;
  switch (row.stage) {
    case "COLLECT_WAIT":
      return row.status === "PAYMENT_PENDING"
        ? "소비자 결제 대기"
        : "소비자 회수 송장 대기";
    case "COLLECTING":
      return "회수 중";
    case "INSPECTION":
      if (row.overdue) return "브랜드 검수 기한 지남";
      return row.status === "ARRIVED"
        ? "브랜드 입고 확인 대기"
        : "브랜드 검수 대기";
    case "RESHIP":
      return "브랜드 재발송 대기";
    case "REJECT_HOLD":
      return row.reshipFee?.status === "PENDING"
        ? "소비자 재발송비 결제 대기"
        : "반려 보류";
    default:
      return row.statusLabel;
  }
}

export function claimHistory(detail: ClaimDetail): Array<HistoryEntry> {
  const { history, summary } = detail.claim;
  return history.map((item, index) => ({
    key: index,
    label: [item.eventLabel, item.detail].filter(Boolean).join(" · "),
    at: item.occurredAt,
    actor:
      item.actorType === "SELLER"
        ? detail.brandName
        : item.actorType === "CONSUMER"
          ? `소비자 ${summary.consumerName}`
          : item.actorLabel,
  }));
}

/** 반품만 — 왜 이만큼 환불되는지 */
export function refundRows(detail: ClaimDetail): Array<AmountRow> {
  const { refund, summary, rejection } = detail.claim;
  if (!refund) return [];
  const isPartial = rejection?.splitFromClaimNumber != null;
  const passed = isPartial ? detail.passedGoodsAmount : null;
  const rows: Array<AmountRow | false> = [
    {
      label: "상품 금액",
      note: passed != null ? "통과한 상품" : undefined,
      amount: passed ?? refund.itemAmount,
    },
    refund.returnFee > 0 && {
      label: "반품 배송비",
      note: "소비자 부담",
      amount: -refund.returnFee,
    },
    refund.initialDeliveryFee > 0 && {
      label: "최초 배송비",
      amount: -refund.initialDeliveryFee,
    },
    refund.requestDeduction === 0 && {
      label: "배송비",
      note: detail.feeBearer === "SELLER" ? "브랜드 부담" : "뺄 배송비가 없음",
      amount: 0,
    },
    refund.paidDeliveryFeeRefund > 0 && {
      label: "처음 낸 배송비",
      note: "주문의 모든 상품이 취소 · 반품됨",
      amount: refund.paidDeliveryFeeRefund,
    },
    isPartial &&
      summary.reshipFee?.status === "DEDUCTED" && {
        label: "반려한 상품의 재발송비",
        amount: -summary.reshipFee.amount,
      },
  ];
  return rows.filter((row) => row !== false);
}
