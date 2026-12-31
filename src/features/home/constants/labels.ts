import type {
  IntegrationKey,
  TodayMetricKey,
  TodoStage,
} from "@/features/home/types";

/** 할 일 칸 — 급한 일 + 공구가 진행되는 순서 5단계 + 입점 · 회원 · 문의(시안 `.ts`) */
export const STAGES: Array<{ value: TodoStage; label: string }> = [
  { value: "CONTRACT", label: "계약" },
  { value: "OPEN", label: "오픈 준비" },
  { value: "SELLING", label: "판매 중" },
  { value: "DELIVERY", label: "배송 · 반품" },
  { value: "SETTLEMENT", label: "정산" },
  { value: "MEMBER", label: "입점 · 회원 · 문의" },
];

interface TodoQueueMeta {
  stage: TodoStage;
  /** 업무 이름 — 시안 규칙표 */
  label: string;
  /** 급한 일 한 줄에서 다르게 부르는 이름 */
  urgentLabel?: string;
  /** 규칙표의 기한이 「없음」인 일 — 7일이 넘으면 지난 날짜만 노랑 */
  noDeadline?: boolean;
}

/** 큐 코드 → 칸 · 이름. 선언 순서가 「그 밖」 목록의 순서다(시안 규칙표 순서) */
export const TODO_QUEUES: Record<string, TodoQueueMeta> = {
  CONTRACT_REVIEW: { stage: "CONTRACT", label: "계약 검토" },
  CONTRACT_EXPIRY: {
    stage: "CONTRACT",
    label: "계약 만료 확인",
    noDeadline: true,
  },
  // 다음 서버가 `CONTRACT_EXPIRY` 대신 준다(AG-16) — 기한이 있다
  CONTRACT_SIGNATURE: { stage: "CONTRACT", label: "계약 서명 확인" },
  CONTRACT_TERMINATION: { stage: "CONTRACT", label: "해지 요청 검토" },
  CONTRACT_CONCLUSION: {
    stage: "CONTRACT",
    label: "공구 생성",
    noDeadline: true,
  },
  OPEN_REVIEW: {
    stage: "OPEN",
    label: "오픈 승인 검토",
    urgentLabel: "공구 오픈 승인",
  },
  EARLY_CLOSE_REQUEST: { stage: "SELLING", label: "조기 마감 요청 검토" },
  SUSPEND_REQUEST: { stage: "SELLING", label: "중단 요청 검토" },
  APPEAL_REVIEW: { stage: "SELLING", label: "의견 검토", noDeadline: true },
  REFUND_FAILED: { stage: "DELIVERY", label: "환불 실패" },
  REFUND_EXECUTION: { stage: "DELIVERY", label: "환불 대기" },
  REFUND_TRANSFER: { stage: "DELIVERY", label: "환불 대기" },
  DELIVERY_EXCEPTION: {
    stage: "DELIVERY",
    label: "배송 이상 확인",
    noDeadline: true,
  },
  PROCESSING_DELAY: {
    stage: "DELIVERY",
    label: "주문 처리 지연 확인",
    noDeadline: true,
  },
  // 다음 서버는 위 둘 대신 아래 둘을 준다(AH-18)
  ORDER_PROCESSING_DELAY: {
    stage: "DELIVERY",
    label: "주문 처리 지연 확인",
    noDeadline: true,
  },
  EXCHANGE_INSPECTION_OVERDUE: {
    stage: "DELIVERY",
    label: "교환 검수 기한 지남 확인",
    noDeadline: true,
  },
  CLAIM_DISPUTE: { stage: "DELIVERY", label: "반려 이의 확인" },
  PAYOUT_FAILED: { stage: "SETTLEMENT", label: "지급 실패" },
  CLAWBACK_UNRECOVERABLE: {
    stage: "SETTLEMENT",
    label: "반환 청구",
    noDeadline: true,
  },
  TAX_INVOICE_ISSUE: {
    stage: "SETTLEMENT",
    label: "수수료 세금계산서 등록",
    urgentLabel: "세금계산서 등록",
  },
  TAX_INVOICE_VERIFY: { stage: "SETTLEMENT", label: "세금계산서 확인" },
  BRAND_APPLICATION: { stage: "MEMBER", label: "브랜드 입점 심사" },
  CREATOR_APPLICATION: { stage: "MEMBER", label: "인플루언서 입점 심사" },
  CHANGE_REQUEST: { stage: "MEMBER", label: "변경 요청 검토" },
  WITHDRAWAL: { stage: "MEMBER", label: "탈퇴 승인 검토" },
  INQUIRY: {
    stage: "MEMBER",
    label: "1:1 문의 답변",
    urgentLabel: "문의 답변 기한 지남",
  },
  POST_REPORT: { stage: "MEMBER", label: "신고 게시물 검토" },
};

/** 모르는 큐가 오면 메뉴로 칸을 정한다 */
export const MENU_STAGE: Record<string, TodoStage> = {
  CONTRACTS: "CONTRACT",
  GROUP_BUYS: "SELLING",
  TRANSACTIONS: "DELIVERY",
  SETTLEMENTS: "SETTLEMENT",
};

/** 제목 줄 연동 이름 — 키를 모르는 연동이 오면 서버 label을 쓴다 */
export const INTEGRATION_LABEL: Record<IntegrationKey, string> = {
  PG: "결제",
  DELIVERY_TRACKING: "배송 추적",
  E_SIGN: "전자서명",
};

/** 연동 순서 — 시안 결제 · 배송 추적 · 전자서명 */
export const INTEGRATION_ORDER: Array<IntegrationKey> = [
  "PG",
  "DELIVERY_TRACKING",
  "E_SIGN",
];

/** 오늘 숫자 4개 — 시안 순서 · 이름 · 단위 */
export const TODAY_METRICS: Array<{
  key: TodayMetricKey;
  label: string;
  unit: string;
}> = [
  { key: "PAID_AMOUNT", label: "오늘 결제 거래액", unit: "원" },
  { key: "ORDERS", label: "오늘 주문", unit: "건" },
  { key: "SIGNUPS", label: "오늘 신규 가입", unit: "명" },
  { key: "CLAIMS", label: "오늘 반품·교환 접수", unit: "건" },
];

/** 홈 카드 · 포커스 — 시안 `.td` `.c1` `.sc` `.gt2` */
export const HOME_CARD =
  "overflow-hidden rounded-[8px] border border-sz-n-200 bg-white";
export const HOME_FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500";
