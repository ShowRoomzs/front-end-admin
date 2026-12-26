import type { RejectionReason } from "@/features/seller/services/sellerService";

export const SELLER_REGISTRATION_STATUS = {
  PENDING: "심사 대기",
  APPROVED: "승인",
  REJECTED: "반려",
} as const;

/**
 * 반려 사유 유형 — 백엔드 RejectionReasonType 6종 전부(시안 02 C1 순서).
 */
export const SELLER_REJECTION_REASONS: Array<{
  value: RejectionReason;
  label: string;
}> = [
  { value: "BUSINESS_REG_NUMBER_MISMATCH", label: "사업자등록번호 불일치" },
  { value: "MAIL_ORDER_REPORT_INCOMPLETE", label: "통신판매업 신고 미완료" },
  { value: "INSUFFICIENT_DOCUMENTS", label: "첨부 서류 불량·누락" },
  { value: "BANK_ACCOUNT_ERROR", label: "계좌 정보 오류" },
  { value: "DUPLICATE_APPLICATION", label: "중복 신청" },
  { value: "OTHER", label: "기타(직접 입력)" },
];

/**
 * 반려 사유 표시용 라벨 — 고르는 칸의 「기타(직접 입력)」과 달리 「기타」로 적는다.
 */
export const SELLER_REJECTION_REASON_LABELS: Record<string, string> = {
  BUSINESS_REG_NUMBER_MISMATCH: "사업자등록번호 불일치",
  MAIL_ORDER_REPORT_INCOMPLETE: "통신판매업 신고 미완료",
  INSUFFICIENT_DOCUMENTS: "첨부 서류 불량·누락",
  BANK_ACCOUNT_ERROR: "계좌 정보 오류",
  DUPLICATE_APPLICATION: "중복 신청",
  OTHER: "기타",
};
