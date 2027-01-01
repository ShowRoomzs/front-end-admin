import type {
  OperatorRefundReason,
  OperatorRefundRequest,
} from "@/features/order/types";

export interface RefundDraft {
  reason: OperatorRefundReason | "";
  amount: number;
  note: string;
  carrierCheck: string;
}

/** 적은 것 → 요청. 빠진 것이 있으면 null. `missedNote`가 있으면 상품 미수령의 근거로 대신 보낸다 */
export function toRefundRequest(
  draft: RefundDraft,
  missedNote?: string
): OperatorRefundRequest | null {
  const { reason, amount } = draft;
  if (!reason || amount <= 0) return null;
  const isNotReceived = reason === "NOT_RECEIVED";
  const carrierCheck = draft.carrierCheck.trim();
  const detail = isNotReceived && missedNote ? missedNote : draft.note.trim();
  if (!detail || (isNotReceived && !carrierCheck)) return null;
  return {
    reason,
    amount,
    detail,
    carrierCheckResult: isNotReceived ? carrierCheck : undefined,
  };
}
