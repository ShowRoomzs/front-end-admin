import type {
  ContractActorType,
  ContractCancelRequestChannel,
  ContractCloseReasonCode,
  ContractEventType,
  ContractReviewRejectReason,
  ContractTerminationReasonCode,
} from "@/features/contract/types";

/** 검토 반려 사유 — 브랜드 화면에 그대로 보인다 */
export const REJECT_REASONS: Array<{
  code: ContractReviewRejectReason;
  label: string;
}> = [
  {
    code: "AGREEMENT_MISMATCH",
    label: "계약 조건이 인플루언서 합의 내용과 다릅니다",
  },
  { code: "INFO_MISMATCH", label: "계약 조건과 상품 정보가 일치하지 않습니다" },
  {
    code: "OBLIGATION_UNVERIFIABLE",
    label: "콘텐츠 의무가 이행 판정 가능한 형태가 아닙니다",
  },
  { code: "TYPO_OR_OMISSION", label: "계약 내용에 오기 · 누락이 있습니다" },
  { code: "ACCOUNT_STATUS", label: "당사자 계정 상태 문제" },
  { code: "ETC", label: "기타(직접 입력)" },
];

export const CANCEL_REASONS: Array<{
  code: ContractCloseReasonCode;
  label: string;
}> = [
  { code: "PARTY_RENEGOTIATION", label: "당사자 요청 · 조건 다시 협의" },
  { code: "PARTY_CANNOT_PROCEED", label: "당사자 요청 · 공구 진행 불가" },
  {
    code: "CONTENT_ERROR_AFTER_REVIEW",
    label: "계약 내용 오류 · 검토 통과 후 발견",
  },
  { code: "ETC", label: "기타(직접 입력)" },
];

export const TERMINATION_REASONS: Array<{
  code: ContractTerminationReasonCode;
  label: string;
}> = [
  { code: "TERMINATE_CANNOT_PROCEED", label: "당사자 요청 · 공구 진행 불가" },
  { code: "TERMINATE_RENEGOTIATION", label: "당사자 요청 · 조건 다시 협의" },
  { code: "TERMINATE_CONTENT_ERROR", label: "계약 내용 오류 · 성립 후 발견" },
  { code: "TERMINATE_OTHER", label: "기타(직접 입력)" },
];

/** 인플루언서 거절 사유 — 서버 글과 시안 글이 다른 것만 */
export const DECLINE_REASON_LABEL: Partial<Record<string, string>> = {
  CONDITION_RENEGOTIATION: "조건 다시 협의",
};

export const CANCEL_REQUEST_CHANNELS: Array<{
  code: ContractCancelRequestChannel;
  label: string;
}> = [
  { code: "THREAD", label: "운영팀 채널" },
  { code: "PHONE", label: "전화" },
  { code: "EMAIL", label: "이메일" },
  { code: "ETC", label: "기타" },
];

export const labelOf = <C extends string>(
  options: Array<{ code: C; label: string }>,
  code: string | null | undefined
) => options.find((option) => option.code === code)?.label;

export const ACTOR_LABEL: Record<ContractActorType, string> = {
  SELLER: "브랜드",
  CREATOR: "인플루언서",
  ADMIN: "운영팀",
  SYSTEM: "시스템",
};

/** 처리 이력 글자. 여기에 없는 이벤트는 다른 줄과 겹치거나 시스템 기록이라 보이지 않는다 */
export const EVENT_LABEL: Partial<Record<ContractEventType, string>> = {
  CREATED: "계약 작성 시작",
  REVIEW_REQUESTED: "검토 요청",
  REVIEW_REQUEST_CANCELED: "검토 요청 취소",
  REVIEW_APPROVED: "검토 승인",
  REVIEW_REJECTED: "검토 반려",
  SIGNATURE_UPDATED: "서명 저장",
  DOCUMENT_UPLOADED: "계약 문서 올림",
  DOCUMENT_DELETED: "계약 문서 삭제",
  CONCLUDED: "공구 생성",
  DECLINED: "인플루언서 거절",
  EXPIRED: "서명 기한이 지나 만료",
  CANCELED: "운영자 취소",
  FIXED_FEE_PAID: "원고료(고정 지급) 지급 기록",
  TERMINATION_REQUESTED: "해지 요청",
  TERMINATION_REQUEST_WITHDRAWN: "해지 요청 취소",
  TERMINATION_REQUEST_REJECTED: "해지 요청 반려",
  TERMINATED: "해지 처리",
  DRAFT_APPROVAL_RECORDED: "초안 승인 기록",
  DELETED: "계약 삭제",
};

export const DOCUMENT_LABEL = {
  GENERATED_DRAFT: "계약서",
  SIGNED_PDF: "서명 완료 계약서",
  AUDIT_TRAIL: "감사추적인증서",
} as const;
