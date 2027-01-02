import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { joinEventText } from "@/common/utils/eventText";
import { ACTOR_LABEL } from "@/features/order/constants/labels";
import { noticeEntry, splitCounts } from "@/features/claim/utils/view";
import type { ClaimDetail } from "@/features/claim/types";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
} from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import type {
  RefundDetail,
  RefundHistory,
  RefundTaskSource,
  RefundItem,
} from "@/features/refund/types";

type RefundState = Pick<RefundItem, "status" | "method">;

/** 지금 상태 — 「환불 대기」 · 「송금 완료」 */
export function refundStateLabel({ status, method }: RefundState) {
  const isTransfer = method === "BANK_TRANSFER";
  switch (status) {
    case "PENDING":
      return isTransfer ? "송금 대기" : "환불 대기";
    case "EXECUTING":
      return "PG 결과 확인 중";
    case "FAILED":
      return "환불 실패";
    case "DONE":
      return isTransfer ? "송금 완료" : "환불 완료";
    case "VOID":
      return "환불 거절";
  }
}

/** 소비자가 계좌를 아직 등록하지 않았다 — 송금 기한은 계좌를 받아야 생긴다 */
export const isAccountWaiting = ({ transfer, status }: RefundDetail) =>
  status === "PENDING" && transfer !== null && transfer.transferDueAt === null;

/** 제목 줄 오른쪽 단계 */
export function refundSteps(detail: RefundDetail) {
  const { status, method } = detail;
  if (status === "VOID") {
    return { steps: ["환불 대기", "환불 거절"], current: 1 };
  }
  if (method === "BANK_TRANSFER") {
    return {
      steps: ["계좌 등록", "송금 대기", "송금 완료"],
      current: status === "DONE" ? 2 : isAccountWaiting(detail) ? 0 : 1,
    };
  }
  if (status === "FAILED") {
    return { steps: ["환불 대기", "환불 실패", "환불 완료"], current: 1 };
  }
  if (status === "EXECUTING") {
    return { steps: ["환불 대기", "결과 확인 중", "환불 완료"], current: 1 };
  }
  return {
    steps: ["환불 대기", "환불 완료"],
    current: status === "DONE" ? 1 : 0,
  };
}

/** 환불하게 된 일 — 서버는 「결제완료 소비자 취소」로 준다 */
export const sourceText = (code: RefundTaskSource, label: string) =>
  code === "USER_CANCEL_BEFORE_PREPARE" ? "소비자 취소" : label;

/** 환불 사유 — 운영자가 고른 사유가 있으면 그것. 검수 무응답은 반품인지 교환인지 함께 적는다 */
export function refundReason(detail: RefundDetail, claim?: ClaimDetail) {
  const { reason, source } = detail;
  if (!reason) return sourceText(source.code, source.label);
  return reason.code === "INSPECTION_UNANSWERED" && claim
    ? `${claimTypeText(claim)} ${reason.label}`
    : reason.label;
}

const claimTypeText = (claim: ClaimDetail) =>
  claim.claim.summary.type === "EXCHANGE" ? "교환" : "반품";

/** PG에서 직접 환불하고 완료로 적은 건 */
export const manualRecord = (detail: RefundDetail) =>
  detail.history.find((item) => item.type === "REFUND_RECORDED_MANUALLY");

/** 이 환불의 이력 — 서버 이름 대신 시안의 말로 적는다 */
function ownLabel(
  item: RefundHistory,
  detail: RefundDetail,
  claim: ClaimDetail | undefined
): string {
  const amount = detail.target && formatWon(detail.target.amount);
  const join = (...parts: Array<string | null | undefined>) =>
    parts.filter(Boolean).join(" · ");
  switch (item.type) {
    case "REFUND_ENQUEUED_BY_OPERATOR":
      return join("운영자 환불", refundReason(detail, claim));
    case "REFUND_EXECUTED":
      return join(item.actor === "ADMIN" ? "환불" : "PG 자동 환불", amount);
    case "REFUND_FAILED":
      return item.actor === "ADMIN"
        ? "다시 보냄 · 실패"
        : join("자동 환불 실패", item.detail);
    case "REFUND_VOIDED":
      return "환불 거절";
    case "REFUND_RECORDED_MANUALLY":
      return "환불 완료 처리 · PG에서 직접 환불";
    default:
      return joinEventText(item.label, item.detail);
  }
}

/** 반품 · 교환에서 검수를 통과한 때와 물건을 돌려받은 때 */
export function claimEvent(
  claim: ClaimDetail | undefined,
  eventType: "INSPECTION_PASSED" | "ARRIVED" | "REQUESTED"
) {
  return claim?.claim.history
    .filter((row) => row.eventType === eventType)
    .at(-1);
}

/** 처리 이력 — 환불 이력에 그 앞의 일(결제 · 배송 · 취소 요청 · 검수 · 정산 · 계좌 등록)을 이어 붙인다 */
export function refundHistory(
  detail: RefundDetail,
  context: {
    order?: AdminOrderDetail;
    group?: AdminOrderGroupDetail;
    claim?: ClaimDetail;
    /** 정산을 지급한 때 */
    settledAt?: string | null;
  } = {}
): Array<HistoryEntry> {
  const { order, group, claim, settledAt } = context;
  const { brandName } = detail.order;
  const consumer = ["소비자", order?.consumer.name].filter(Boolean).join(" ");
  const rows: Array<{ label: string; at: string; actor: string }> =
    detail.history.map((item) => ({
      label: ownLabel(item, detail, claim),
      at: item.at,
      actor:
        item.actorName ??
        (item.actor === "SELLER"
          ? brandName
          : (ACTOR_LABEL[item.actor] ?? item.actor)),
    }));
  const add = (
    label: string,
    at: string | null | undefined,
    actor = ACTOR_LABEL.SYSTEM
  ) => at && rows.push({ label, at, actor });
  /** 한 번만 일어나는 일이라 마지막 것을 본다 */
  const groupEvent = (type: string) =>
    group?.history.filter((row) => row.eventType === type).at(-1)?.occurredAt;

  // 저절로 나간 환불은 서버 이력이 비어 있어 보낸 때로 적는다
  if (
    detail.method === "PG_CANCEL" &&
    detail.status === "DONE" &&
    !detail.execution?.executedBy &&
    !detail.history.some(
      ({ type }) =>
        type === "REFUND_EXECUTED" || type === "REFUND_RECORDED_MANUALLY"
    )
  ) {
    add(
      ["PG 자동 환불", detail.target && formatWon(detail.target.amount)]
        .filter(Boolean)
        .join(" · "),
      detail.execution?.executedAt
    );
  }

  if (detail.method === "BANK_TRANSFER") {
    const request = detail.transfer?.accountRequest;
    add("환불계좌 등록", request?.accountReceivedAt, consumer);
    add("환불계좌 등록 요청", request?.requestedAt);
  } else if (detail.source.claimId !== null) {
    if (detail.reason) {
      const requested = claimEvent(claim, "REQUESTED");
      if (claim)
        add(`${claimTypeText(claim)} 신청`, requested?.occurredAt, consumer);
      if (claim && detail.reason.code === "INSPECTION_UNANSWERED")
        noticeEntry(claim).forEach((row) => add(String(row.label), row.at));
    } else {
      const counts = claim && splitCounts(claim);
      add(
        counts
          ? `검수 · ${counts.passed}개 통과, ${counts.rejected}개 반려`
          : "검수 통과",
        claimEvent(claim, "INSPECTION_PASSED")?.occurredAt,
        brandName
      );
    }
  } else if (detail.source.cancelRequestId !== null) {
    add("취소 요청 승인", groupEvent("CANCEL_REQUEST_APPROVED"), brandName);
    add("소비자 취소 요청", groupEvent("CANCEL_REQUESTED"), consumer);
  } else if (detail.source.code === "USER_CANCEL_BEFORE_PREPARE") {
    add("소비자 취소", groupEvent("CANCELLED_BY_CONSUMER"), consumer);
  } else if (detail.source.code === "RETURN_COMPLETED") {
    add("반송 완료", groupEvent("RETURN_COMPLETED"), ACTOR_LABEL.TRACKER);
  } else if (detail.source.code === "SELLER_DIRECT_CANCEL") {
    const cancelled = group?.history
      .filter((row) => row.eventType === "CANCELLED_BY_SELLER")
      .at(-1);
    add(
      detail.source.label,
      cancelled?.occurredAt,
      cancelled?.actorName ?? brandName
    );
  } else if (detail.reason) {
    const confirmedAt = group?.purchaseConfirm?.confirmedAt;
    add("정산 지급", settledAt);
    add("구매확정", confirmedAt);
    add(
      "배송완료",
      group?.shipping.deliveredAt,
      group?.shipping.deliveredSourceLabel ?? ACTOR_LABEL.TRACKER
    );
    if (!confirmedAt) add("결제 완료", order?.paidAt, consumer);
  }
  return rows
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((row, key) => ({ key, ...row }));
}
