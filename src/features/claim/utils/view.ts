import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { joinEventText } from "@/common/utils/eventText";
import { CLAIM_OUTCOME_LABEL } from "@/features/claim/constants/params";
import type {
  ClaimDetail,
  ClaimHistoryItem,
  ClaimReason,
  ClaimTask,
} from "@/features/claim/types";
import type { AmountRow } from "@/features/order/components/shared/detailParts";
import type { AdminOrderDetail } from "@/features/order/types";
import { formatMonthDay, formatWon } from "@/features/order/utils/format";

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
      ? [...BEFORE_INSPECT, "원래 상품 재발송"]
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

export type ClaimTaskKind = "DISPUTE" | "UNANSWERED" | "INSPECTION";

/** 반려가 아니라 브랜드가 사유를 바꿔 소비자에게 물린 배송비에 낸 이의 */
export const isFreightDispute = (detail: ClaimDetail) =>
  !detail.claim.rejection &&
  detail.claim.inspection?.result === "REASON_OVERTURNED";

/**
 * 운영자가 지금 할 수 있는 처리 — 서버가 허용한 것만.
 * 브랜드가 탈퇴했는지는 상세에 없어 「처리할 일」의 종류로 안다.
 */
export function claimTaskKind(
  detail: ClaimDetail,
  task?: ClaimTask
): ClaimTaskKind | null {
  // 반려를 유지한 뒤에도 `canAcceptDispute`는 참이다 — 판정은 한 번뿐이라 다시 받지 않는다
  const isDecided = !!detail.claim.summary.dispute?.decidedAt;
  if (detail.canAcceptDispute && detail.dispute && !isDecided) return "DISPUTE";
  if (task?.kind === "WITHDRAWN_INSPECTION") return "INSPECTION";
  return detail.canRefundUnanswered ? "UNANSWERED" : null;
}

/** 반려에 낸 이의를 받아들여 환불 대기에 넣은 건 — 서버는 환불하기 전에도 「환불 완료」로 준다 */
export const isAcceptedRefund = ({ claim }: ClaimDetail) =>
  !!claim.summary.dispute?.accepted &&
  !!claim.rejection &&
  claim.summary.outcome?.code === "REFUNDED";

/** 「지금」의 제목 — 누구 차례인지 */
export function claimNowTitle(
  detail: ClaimDetail,
  kind: ClaimTaskKind | null
): string {
  const row = detail.claim.summary;
  if (kind === "DISPUTE") return "소비자 이의 판정";
  if (kind === "INSPECTION") return "운영자가 검수할 차례";
  if (detail.canRefundUnanswered) return "브랜드가 검수에 답하지 않음";
  if (isAcceptedRefund(detail)) {
    return detail.refundExecutedAt ? "환불 완료" : "환불 대기";
  }
  if (row.outcome) {
    return CLAIM_OUTCOME_LABEL[row.outcome.code] ?? row.outcome.label;
  }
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

/** 이력 한 줄의 글 — 시안의 이름으로 적고, 시안에 없는 일은 서버가 준 그대로 둔다 */
function historyLabel(
  detail: ClaimDetail,
  item: ClaimHistoryItem,
  exchangeFee: number | undefined
): string {
  const { summary, rejection, refund, reshipFeeCharged } = detail.claim;
  const { reshipFee, type, dispute, outcome } = summary;
  const asServer = joinEventText(item.eventLabel, item.detail);
  /** 반려하면서 소비자에게 결제를 청한 재발송비 */
  const requested =
    rejection &&
    reshipFee &&
    ["PENDING", "PAID", "VOID"].includes(reshipFee.status)
      ? reshipFee
      : null;
  switch (item.eventType) {
    case "REQUESTED":
      if (item.actorType === "ADMIN") return "하자 반품 접수";
      if (type === "RETURN") return "반품 신청 · 구매확정 멈춤";
      return reshipFeeCharged && exchangeFee
        ? `교환 신청 · 교환 배송비 ${formatWon(exchangeFee)} 결제`
        : reshipFeeCharged
          ? "교환 신청 · 교환 배송비 결제"
          : "교환 신청 · 구매확정 멈춤";
    case "ARRIVED":
      return "돌려받음";
    case "INSPECTION_REJECTED":
      if (requested) {
        return `검수 반려 · ${formatWon(requested.amount)} 결제 요청`;
      }
      return type === "EXCHANGE" && reshipFee?.status === "COVERED"
        ? "검수 반려 · 원래 상품 재발송 대기"
        : asServer;
    case "INSPECTION_PASSED": {
      const partner = splitPartner(detail);
      return partner && !rejection
        ? `검수 · ${summary.quantity}개 통과 · ${partner.quantity}개 반려`
        : asServer;
    }
    case "REASON_OVERTURNED":
      return refund && refund.requestDeduction > 0
        ? `사유 변경 · 배송비 ${formatWon(refund.requestDeduction)}을 뺌`
        : "사유 변경 · 배송비를 소비자가 냄";
    case "DISPUTE_FILED":
      return requested
        ? "소비자 이의 접수 · 결제 기한 멈춤"
        : "소비자 이의 접수";
    // 판정 글은 「운영자 판정」에 따로 있어 이력에는 이름만 둔다
    case "DISPUTE_ACCEPTED":
      return outcome?.code === "REFUNDED"
        ? "이의 받아들임 · 환불 대기에 넣음"
        : "이의 받아들임";
    case "DISPUTE_REJECT_KEPT":
      return dispute?.decisionReason ? "이의 판정 · 반려 유지" : asServer;
    case "REFUND_EXECUTED":
      return `PG 자동 환불${item.detail ? ` · ${item.detail}` : ""}`;
    default:
      return asServer;
  }
}

/** 검수 기한이 지나 브랜드에 보낸 알림 — 서버는 횟수와 마지막 시각만 준다 */
export function noticeEntry({
  inspectNotice,
}: ClaimDetail): Array<HistoryEntry> {
  const { count, lastAt } = inspectNotice;
  if (count === 0 || !lastAt) return [];
  return [
    {
      key: "notice",
      label:
        count === 1
          ? "검수 기한 지남 · 자동 알림 1회"
          : `자동 알림 ${count}회 · 브랜드 답 없음`,
      at: lastAt,
      actor: "시스템",
    },
  ];
}

export function claimHistory(
  detail: ClaimDetail,
  order: AdminOrderDetail | undefined
): Array<HistoryEntry> {
  const { history, summary } = detail.claim;
  const exchangeFee = exchangeFeePayment(detail, order)?.amount;
  const isOverturned = history.some(
    ({ eventType }) => eventType === "REASON_OVERTURNED"
  );
  // 재발송비를 어떻게 셈했는지는 반려 줄에, 사유를 바꾼 통과는 「사유 변경」 줄에 이미 있다
  const shown = history.filter(
    ({ eventType }) =>
      eventType !== "RESHIP_FEE_SETTLED" &&
      !(isOverturned && eventType === "INSPECTION_PASSED")
  );
  const entries = shown.map((item, index) => ({
    key: index,
    label: historyLabel(detail, item, exchangeFee),
    at: item.occurredAt,
    actor:
      item.actorType === "SELLER"
        ? detail.brandName
        : item.actorType === "CONSUMER"
          ? `소비자 ${summary.consumerName}`
          : item.actorLabel,
  }));
  return [...noticeEntry(detail), ...entries].sort((a, b) =>
    (b.at ?? "").localeCompare(a.at ?? "")
  );
}

export const eventAt = (detail: ClaimDetail, eventType: string) =>
  detail.claim.history.find((item) => item.eventType === eventType)
    ?.occurredAt ?? null;

/** 신청할 때 브랜드가 배송비를 내는 사유 */
const SELLER_REASONS: ReadonlyArray<ClaimReason> = [
  "DAMAGED_OR_DEFECTIVE",
  "WRONG_OR_LATE_DELIVERY",
];

/** 배송비 부담 — 신청한 뒤 바뀌었으면 무엇에서 바뀌었는지까지 */
export function feeBearerText(detail: ClaimDetail): string {
  const { rejection, inspection, summary, history } = detail.claim;
  const isNowSeller = detail.feeBearer === "SELLER";
  if (inspection?.result === "REASON_OVERTURNED" && !isNowSeller) {
    return "브랜드에서 소비자로 바뀜";
  }
  const isChanged =
    isNowSeller &&
    !SELLER_REASONS.includes(summary.reasonCode) &&
    (rejection?.faultChangedToSeller ||
      summary.dispute?.accepted ||
      history.some((item) => item.eventType === "FAULT_ACCEPTED_ON_PASS"));
  if (isChanged) return "소비자에서 브랜드로 바뀜";
  return isNowSeller ? "브랜드" : "소비자";
}

/** 이 상자에서 소비자가 미리 낸 교환 배송비 결제 */
export const exchangeFeePayment = (
  detail: ClaimDetail,
  order: AdminOrderDetail | undefined
) =>
  order?.additionalPayments.find(
    (payment) =>
      payment.collectionId === detail.claim.summary.collection?.collectionId &&
      payment.chargeType === "EXCHANGE_RESHIP"
  );

/** 구매확정된 날 — 확정되지 않았으면 null */
export function confirmedText(
  detail: ClaimDetail,
  order: AdminOrderDetail | undefined
): string | null {
  const group = order?.groups.find(
    (item) => item.deliveryGroupId === detail.deliveryGroupId
  );
  const at = group?.purchaseConfirm?.confirmedAt;
  if (!at) return null;
  const isAuto = group.history.some((item) =>
    /^구매확정.*자동/.test(item.label)
  );
  return `${formatMonthDay(at)}${isAuto ? " · 자동" : ""}`;
}

/**
 * 한 상품 가운데 일부만 반려하면 접수번호가 둘로 나뉜다 — 나뉜 상대.
 * 한 상자에 같은 상품 · 옵션이 또 있으면 그것이다.
 */
export const splitPartner = ({ claim }: ClaimDetail) =>
  claim.sameBoxClaims.find(
    (item) =>
      item.claimNumber === claim.rejection?.splitFromClaimNumber ||
      (!claim.rejection &&
        claim.summary.inspectionResult !== null &&
        item.productName === claim.summary.productName &&
        item.optionName === claim.summary.optionName)
  );

/** 한 상품을 나눠 판정했을 때 통과한 수와 반려한 수 — 통과한 금액을 단가로 나눈다 */
export function splitCounts({ claim, passedGoodsAmount }: ClaimDetail) {
  const items = claim.summary.orderItems.filter(
    (item) => item.claimedQuantity > 0
  );
  if (items.length !== 1 || passedGoodsAmount == null) return null;
  const [{ price, claimedQuantity }] = items;
  const passed = passedGoodsAmount / price;
  return Number.isInteger(passed) && passed > 0 && passed < claimedQuantity
    ? { passed, rejected: claimedQuantity - passed }
    : null;
}

/** 반품만 — 왜 이만큼 환불되는지 */
export function refundRows(detail: ClaimDetail): Array<AmountRow> {
  const { refund, summary, rejection } = detail.claim;
  if (!refund) return [];
  if (isAcceptedRefund(detail)) {
    const goods = summary.orderItems.reduce(
      (sum, item) => sum + item.price * item.claimedQuantity,
      0
    );
    return [
      { label: "상품 금액", amount: goods },
      {
        label: "배송비",
        note: "브랜드 부담으로 바뀜",
        amount: (summary.amount ?? goods) - goods,
      },
    ];
  }
  const partner = splitPartner(detail);
  const isPartial = rejection?.splitFromClaimNumber != null;
  const passed = isPartial ? detail.passedGoodsAmount : null;
  const counts = isPartial ? splitCounts(detail) : null;
  const isAllReturned =
    !partner &&
    !isPartial &&
    summary.orderItems.every(
      (item) => item.claimedQuantity === item.orderedQuantity
    );
  const rows: Array<AmountRow | false> = [
    {
      label: "상품 금액",
      note: counts
        ? `통과한 ${counts.passed}개`
        : passed != null || partner
          ? "통과한 상품"
          : undefined,
      amount: passed ?? refund.itemAmount,
    },
    refund.returnFee > 0 && {
      label: "반품 배송비",
      note: "소비자 부담 · 편도",
      amount: -refund.returnFee,
    },
    refund.initialDeliveryFee > 0 && {
      label: "최초 배송비",
      note: isAllReturned
        ? "무료배송 주문 · 남은 상품 없음"
        : detail.deductionReason?.includes("미만")
          ? "무료배송 기준보다 적게 남음"
          : "무료배송으로 보낸 주문",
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
        label: counts
          ? `반려한 ${counts.rejected}개의 재발송비`
          : "반려한 상품의 재발송비",
        note: "편도",
        amount: -summary.reshipFee.amount,
      },
  ];
  const shown = rows.filter((row) => row !== false);
  // 같은 상자에서 반려한 상품의 재발송비는 통과한 쪽 상세에 금액이 없다 — 환불액과의 차이가 그 값이다
  const gap =
    shown.reduce((sum, row) => sum + row.amount, 0) -
    refund.requestExpectedAmount;
  return !isPartial &&
    gap > 0 &&
    detail.claim.sameBoxClaims.length > 0 &&
    detail.passedGoodsAmount === refund.itemAmount
    ? [
        ...shown,
        {
          label: partner
            ? `반려한 ${partner.quantity}개의 재발송비`
            : "반려한 상품의 재발송비",
          note: "편도",
          amount: -gap,
        },
      ]
    : shown;
}
