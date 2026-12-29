import { LEGACY_RESIDENT_NUMBER_MISSING } from "@/features/settlement/constants/params";
import type {
  SettlementDetail,
  SettlementStatus,
  TaxDocument,
  TaxDocumentStatus,
  TaxDocumentType,
} from "@/features/settlement/types";
import { md } from "@/features/settlement/utils/format";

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

/** 지급을 멈춘 사유 — 폐기된 주민번호 미등록 코드는 옛 서버가 내려 줘도 보이지 않는다(기-12) */
export function activeBlockReasons(
  detail: SettlementDetail
): SettlementDetail["rail"]["blockReasons"] {
  return detail.rail.blockReasons.filter(
    (reason) => reason.code !== LEGACY_RESIDENT_NUMBER_MISSING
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

/** 증빙 표의 「지금」 */
export function documentStateText(doc: TaxDocument): string {
  switch (doc.type) {
    case "WITHHOLDING_RECEIPT":
      return doc.status === "GENERATED"
        ? on(doc.issuedDate, "발급")
        : "지급하면 자동 발급";
    case "CREATOR_TAX_INVOICE":
      if (doc.status === "SUBMITTED")
        return `${on(doc.submittedAt, "제출")} · 확인 전`;
      if (doc.status === "VERIFIED") return on(doc.verifiedAt, "승인");
      if (doc.status === "REJECTED") return "반려 · 다시 제출 전";
      return `제출 전${until(doc.dueDate)}`;
    case "CREATOR_CASH_RECEIPT":
      if (doc.submitOverdue) return `미제출${until(doc.dueDate)}`;
      if (doc.status === "SUBMITTED")
        return `${on(doc.submittedAt, "제출")} · 브랜드 확인 전`;
      if (doc.status === "VERIFIED") return on(doc.verifiedAt, "확인");
      if (doc.status === "REJECTED") return "브랜드가 반려 · 다시 제출 전";
      return `제출 전${until(doc.dueDate)}`;
    default:
      return doc.status === "ISSUED"
        ? on(doc.issuedDate, "발행")
        : `발행 전${until(doc.dueDate)}`;
  }
}
