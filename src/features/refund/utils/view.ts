import type { HistoryEntry } from "@/common/components/Panel/HistorySection";
import { ACTOR_LABEL } from "@/features/order/constants/labels";
import type { RefundDetail, RefundItem } from "@/features/refund/types";

type RefundState = Pick<RefundItem, "status" | "method">;

/** 할 일 — 처리할 일 표의 첫 열 */
export function refundTaskLabel(item: RefundState) {
  if (item.method === "BANK_TRANSFER") return "계좌로 보내기";
  return item.status === "FAILED" ? "다시 보내기" : "환불하기";
}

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

/** 소비자의 계좌를 아직 모른다 */
export const isAccountWaiting = ({ transfer, status }: RefundDetail) =>
  status === "PENDING" &&
  transfer !== null &&
  !transfer.suggestedAccount &&
  transfer.linkedInquiryId === null;

/** 제목 줄 오른쪽 단계 */
export function refundSteps(detail: RefundDetail) {
  const { status, method } = detail;
  if (status === "VOID") {
    return { steps: ["환불 대기", "환불 거절"], current: 1, isClosed: true };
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

/** 환불 사유 — 운영자가 고른 사유가 있으면 그것 */
export const refundReason = (detail: RefundDetail) =>
  detail.reason?.label ?? detail.source.label;

/** PG에서 직접 환불하고 완료로 적은 건 */
export const manualRecord = (detail: RefundDetail) =>
  detail.history.find((item) => item.type === "REFUND_RECORDED_MANUALLY");

export function refundHistory(detail: RefundDetail): Array<HistoryEntry> {
  return detail.history
    .map((item, index) => ({
      key: index,
      label: [item.label, item.detail].filter(Boolean).join(" · "),
      at: item.at,
      actor:
        item.actorName ??
        (item.actor === "SELLER"
          ? detail.order.brandName
          : (ACTOR_LABEL[item.actor] ?? item.actor)),
    }))
    .sort((a, b) => b.at.localeCompare(a.at));
}
