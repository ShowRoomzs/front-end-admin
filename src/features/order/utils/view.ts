import { parseServerDateTime } from "@/common/utils/formatDate";
import { issueLabel } from "@/features/order/constants/labels";
import type {
  AdminOrderActiveClaim,
  AdminOrderDetail,
  AdminOrderGroupDetail,
  FulfillmentStatus,
} from "@/features/order/types";

const STEPS = ["신규", "상품준비중", "배송중", "배송완료", "구매확정"];
const STEP_INDEX: Partial<Record<FulfillmentStatus, number>> = {
  PENDING: 0,
  NEW: 0,
  PREPARING: 1,
  SHIPPING: 2,
  RETURNING: 2,
  DELIVERED: 3,
  CONFIRMED: 4,
};

export function orderSteps(group: AdminOrderGroupDetail) {
  if (group.status === "CANCELLED") {
    return { steps: ["신규", "취소"], current: 1, isClosed: true };
  }
  const steps =
    group.status === "RETURNING"
      ? STEPS.map((step) => (step === "배송중" ? "반송 중" : step))
      : STEPS;
  return { steps, current: STEP_INDEX[group.status] ?? 0 };
}

/** 응답 기한이 지난 취소 요청 — 운영자가 대신 승인할 수 있다 */
export function isCancelRequestOverdue(group: AdminOrderGroupDetail) {
  return (
    !!group.cancelRequest &&
    parseServerDateTime(group.cancelRequest.respondDueAt).isBefore(new Date())
  );
}

export type OrderTaskKind = "SHIPMENT" | "CANCEL_REQUEST";

/** 이 하위주문에서 운영자가 대신 할 일 */
export function groupTaskKind(
  group: AdminOrderGroupDetail
): OrderTaskKind | null {
  if (group.actions.canRegisterShipment) return "SHIPMENT";
  return isCancelRequestOverdue(group) ? "CANCEL_REQUEST" : null;
}

const claimText = (claim: AdminOrderActiveClaim) =>
  `${claim.type === "RETURN" ? "반품" : "교환"} · ${claim.statusLabel}`;

/** 「지금」의 제목 — 누구 차례인지 */
export function nowTitle(group: AdminOrderGroupDetail): string {
  const { shipping, stallChoice } = group;
  if (group.status === "CANCELLED") {
    const isRefunded =
      group.refunds.length > 0 &&
      group.refunds.every((refund) => refund.status === "DONE");
    if (group.refunds.some((refund) => refund.status === "FAILED")) {
      return "취소 완료 · 환불 실패";
    }
    return isRefunded ? "취소 · 환불 완료" : "취소 완료";
  }
  if (group.cancelRequest) {
    return isCancelRequestOverdue(group)
      ? "브랜드 취소 응답 없음"
      : "브랜드 취소 응답 대기";
  }
  if (group.activeClaims.length > 0) return claimText(group.activeClaims[0]);
  switch (group.status) {
    case "PENDING":
      return "결제 대기";
    case "NEW":
    case "PREPARING":
      return shipping.shipOverdue
        ? "브랜드 발송 기한 지남"
        : "브랜드 발송 대기";
    case "SHIPPING":
    case "RETURNING":
      if (stallChoice?.state === "OPEN") return "소비자 선택 대기";
      if (stallChoice?.state === "CHOSEN") {
        return `브랜드 처리 대기 · ${stallChoice.choiceLabel ?? ""}`;
      }
      return (
        issueLabel({
          status: group.status,
          trackingAlert: shipping.trackingAlert,
        }) ?? "배송중"
      );
    case "DELIVERED":
      return "구매확정 대기";
    default:
      return "구매확정 완료";
  }
}

/** 상품 합계 — 취소 · 반품된 상품도 산 만큼 센다 */
export const itemsAmount = (group: AdminOrderGroupDetail) =>
  group.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

/** 배송비 — 서버가 따로 주지 않아 브랜드가 한 곳인 주문만 결제 금액에서 상품 합계를 뺀다 */
export function deliveryFeeOf(
  detail: AdminOrderDetail,
  group: AdminOrderGroupDetail
) {
  if (detail.groups.length > 1 || !detail.payment) return null;
  const fee = detail.payment.amount - itemsAmount(group);
  return fee >= 0 ? fee : null;
}

/** 하위주문 전체를 취소할 때 PG가 돌려줄 돈 — 확실하지 않으면(브랜드 2곳 이상) null */
export function cancelRefundAmount(detail: AdminOrderDetail) {
  return detail.groups.length === 1 && detail.payment
    ? detail.payment.amount - detail.payment.cancelledAmount
    : null;
}
