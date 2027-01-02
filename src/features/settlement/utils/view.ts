import { joinEventText } from "@/common/utils/eventText";
import type {
  SettlementDetail,
  SettlementHistory,
  SettlementStatus,
  TaxDocument,
  TaxDocumentStatus,
  TaxDocumentType,
} from "@/features/settlement/types";
import { md, won } from "@/features/settlement/utils/format";
import { withSubjectParticle } from "@/features/thread/utils/format";

/** 확정 전(정산 확인 중 · 조정 협의) — 지급 · 증빙이 비어 있다 */
export function isBeforeConfirm(status: SettlementStatus): boolean {
  return status === "REVIEWING" || status === "ADJUSTING";
}

export function creatorInvoiceOf(
  detail: SettlementDetail
): TaxDocument | undefined {
  return detail.taxDocuments.find((doc) => doc.type === "CREATOR_TAX_INVOICE");
}

export function cashReceiptOf(
  detail: SettlementDetail
): TaxDocument | undefined {
  return detail.taxDocuments.find((doc) => doc.type === "CREATOR_CASH_RECEIPT");
}

export function isBrandInvoice(type: TaxDocumentType): boolean {
  return type === "BRAND_TAX_INVOICE" || type === "BRAND_TAX_INVOICE_CREDIT";
}

/** 인플루언서 세금계산서가 확인 전 — 인플루언서 지급을 막는다 */
export function isInvoiceOpen(status: TaxDocumentStatus | undefined): boolean {
  return (
    status === "PENDING_INPUT" ||
    status === "SUBMITTED" ||
    status === "REJECTED"
  );
}

export const DOCUMENT_NAME: Record<TaxDocumentType, string> = {
  WITHHOLDING_RECEIPT: "원천징수영수증",
  CREATOR_TAX_INVOICE: "세금계산서",
  CREATOR_CASH_RECEIPT: "현금영수증",
  BRAND_TAX_INVOICE: "수수료 세금계산서",
  BRAND_TAX_INVOICE_CREDIT: "수정세금계산서",
};

/** 「10.10까지」 — 기한이 없으면 빈 글자 */
function until(dueDate: string | null) {
  return dueDate ? ` · ${md(dueDate)}까지` : "";
}

/** 「09.11 등록」 — 날짜를 모르면 낱말만 */
function on(at: string | null, word: string) {
  return at ? `${md(at)} ${word}` : word;
}

const CONFIRMED_BY = { BRAND: "브랜드 확인", AUTO: "자동 확인" };

/** 수수료 세금계산서 · 수정세금계산서를 등록한 때 — 문서는 발행일만 주어 처리 이력에서 찾는다 */
export function invoiceRegisteredAt(
  doc: TaxDocument,
  history: Array<SettlementHistory>
): string | null {
  return (
    history.find(
      (row) =>
        row.eventType === "BRAND_INVOICE_ISSUED" &&
        (row.detail?.startsWith("수정세금계산서") ?? false) ===
          (doc.type === "BRAND_TAX_INVOICE_CREDIT")
    )?.occurredAt ?? null
  );
}

/** 처리 이력의 이름 — 서버 이름 대신 시안의 말로 적는다 */
export function historyText(
  row: SettlementHistory,
  /** 금액을 다시 계산하게 한 환불 */
  refund: { refundNo: string; orderNumber: string; amount: number } | null
): string {
  const first = row.detail?.split(" · ")[0];
  switch (row.eventType) {
    case "CREATED":
      return "주문 모두 종료 · 정산 시작";
    case "AUTO_CONFIRMED":
      return "자동 확정 · 조정 요청 없음";
    case "BRAND_INVOICE_ISSUED":
      return first?.startsWith("수정세금계산서")
        ? "수정세금계산서 등록"
        : "수수료 세금계산서 등록";
    case "ADJUSTMENT_REQUESTED":
      return `${withSubjectParticle(row.actorLabel)} 조정 요청`;
    case "ADJUSTMENT_COUNTERED": {
      const offered = row.detail?.match(/[\d,]+원/)?.[0];
      return offered
        ? `${withSubjectParticle(row.actorLabel)} ${offered} 제안`
        : joinEventText(row.label, row.detail);
    }
    case "CONFIRMED_BY_EXPIRY":
      return "조정 기한 만료 · 원래 금액으로 확정";
    case "TAX_INVOICE_SUBMITTED":
      return "세금계산서 제출";
    case "CASH_RECEIPT_SUBMITTED":
      return "현금영수증 제출";
    case "WITHHOLDING_RECEIPT_SKIPPED":
      return [row.label, first].filter(Boolean).join(" · ");
    case "TAX_INVOICE_REJECTED":
      return "세금계산서 반려";
    case "PAYOUT_PAID":
    case "PAYOUT_FAILED":
      return [row.label, first].filter(Boolean).join(" · ");
    case "RECALCULATED":
      return [
        "금액 다시 계산",
        refund && refund.refundNo === first
          ? `${refund.orderNumber} 환불 ${won(refund.amount)}`
          : first,
      ]
        .filter(Boolean)
        .join(" · ");
    default:
      return joinEventText(row.label, row.detail);
  }
}

/** 증빙 표의 「지금」 */
export function documentStateText(
  doc: TaxDocument,
  /** 세금계산서를 반려한 때(처리 이력) */
  rejectedAt?: string,
  /** 수수료 세금계산서를 등록한 때(처리 이력) */
  registeredAt?: string | null
): string {
  switch (doc.type) {
    case "WITHHOLDING_RECEIPT":
      return doc.status === "GENERATED"
        ? on(doc.issuedDate, "발급")
        : "지급하면 자동 발급";
    case "CREATOR_TAX_INVOICE":
      if (doc.status === "SUBMITTED")
        return `${on(doc.submittedAt, "제출")} · 확인 전`;
      if (doc.status === "VERIFIED") return on(doc.verifiedAt, "승인");
      if (doc.status === "REJECTED")
        return `${on(rejectedAt ?? null, "반려")} · 다시 제출 전`;
      return `제출 전${until(doc.dueDate)}`;
    case "CREATOR_CASH_RECEIPT":
      if (doc.submitOverdue) return `미제출${until(doc.dueDate)}`;
      if (doc.status === "SUBMITTED")
        return `${on(doc.submittedAt, "제출")} · 브랜드 확인 전`;
      if (doc.status === "VERIFIED")
        return on(
          doc.verifiedAt,
          doc.confirmedBy ? CONFIRMED_BY[doc.confirmedBy] : "확인"
        );
      if (doc.status === "REJECTED") return "브랜드가 반려 · 다시 제출 전";
      // 기한은 지급한 날부터 센다 — 없으면 아직 지급 전이다
      return doc.dueDate
        ? `제출 전${until(doc.dueDate)}`
        : "지급한 날 발급 · 5일 안에 제출";
    default:
      return doc.status === "ISSUED"
        ? registeredAt
          ? on(registeredAt, "등록")
          : on(doc.issuedDate, "발행")
        : `발행 전${until(doc.dueDate)}`;
  }
}
