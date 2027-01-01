import type {
  AccountAccessReason,
  SettlementStatus,
} from "@/features/settlement/types";

/** 정산 관리는 하위 메뉴 없이 공구 정산 하나다 — 원고료(고정 지급)는 브랜드가 직접 지급해 여기서 다루지 않는다 */
export const SETTLEMENT_LIST_PATH = "/settlement/group-buy";

/** 인플루언서 회원 상세 */
export const INFLUENCER_DETAIL_PATH = "/showroom/list";

/** 브랜드 회원 상세(마켓 상세) */
export const BRAND_DETAIL_PATH = "/market/list";

export const HOMETAX_URL = "https://www.hometax.go.kr";

export const SETTLEMENT_QUERY_KEYS = {
  LIST: "adminSettlementList",
  DETAIL: "adminSettlementDetail",
  /** 증빙 파일 */
  FILE: "adminSettlementFile",
} as const;

/** 목록 맨 위 글자 줄 */
export type SettlementView = "TODO" | "PAYABLE" | "PAID" | "REFUND";

const SETTLEMENT_VIEWS: Array<SettlementView> = [
  "TODO",
  "PAYABLE",
  "PAID",
  "REFUND",
];

/** 옛 탭 이름으로 저장된 주소(홈 할 일 · 즐겨찾기) → 지금 이름 */
const LEGACY_TAB: Record<string, SettlementView> = {
  PAYOUT_FAILED: "TODO",
  EVIDENCE: "TODO",
  CASH_RECEIPT_OVERDUE: "PAID",
  CLAWBACK: "REFUND",
  REVIEWING: "PAYABLE",
  ADJUSTING: "PAYABLE",
  ALL: "PAYABLE",
};

export function toSettlementView(tab: string): SettlementView {
  return (
    SETTLEMENT_VIEWS.find((view) => view === tab) ?? LEGACY_TAB[tab] ?? "TODO"
  );
}

export const PAGE_SIZE = 20;

/** 주소에 두는 목록 조건 — 기본값과 같은 것은 적지 않는다 */
export const SETTLEMENT_LIST_DEFAULTS = {
  tab: "TODO" as string,
  keyword: "",
  brand: "",
  creator: "",
  /** `YYYY-MM` */
  month: "",
  sort: "DUE" as string,
  /** 현금영수증 미제출만 — `Y` */
  receipt: "",
  /** 브랜드 · 인플루언서 상세에서 넘어온 회원 ID */
  marketId: "",
  creatorId: "",
  page: 1,
  size: PAGE_SIZE,
};

/** 서버 이름 대신 화면 낱말(쓰지 않는 말 — 분배 · 재분배 · 미회수) */
export const STATUS_TEXT: Record<SettlementStatus, string> = {
  REVIEWING: "정산 확인 중",
  ADJUSTING: "조정 협의",
  PAYOUT_SCHEDULED: "지급 예정",
  PAID: "지급 완료",
  PAYOUT_FAILED: "지급 실패",
};

/** 발행한 PDF 상한(settlement.tax-invoice-attachment-max-bytes) */
export const BRAND_INVOICE_MAX_BYTES = 10 * 1024 * 1024;

/** 세금계산서 확인 전이라 인플루언서 지급을 기다리는 중 — 증빙 줄이 따로 말한다 */
export const TAX_INVOICE_UNVERIFIED = "TAX_INVOICE_UNVERIFIED";
/** 계정 정지로 지급을 멈춘 사유 코드 */
export const BRAND_SUSPENDED = "BRAND_SUSPENDED";
export const CREATOR_SUSPENDED = "CREATOR_SUSPENDED";

/** 세금계산서 반려 사유(시안 M3) */
export const INVOICE_REJECT_REASONS = [
  "공급가액이 다름",
  "공급받는자가 다름",
  "공급자가 다름",
  "작성일자가 다름",
  "홈택스에서 조회되지 않음",
  "다른 정산에 낸 세금계산서",
  "파일을 읽을 수 없음",
];

/** 계좌번호를 보는 사유(시안 M9) — 서버에는 가장 가까운 사유로 남긴다 */
export const ACCOUNT_VIEW_REASONS: Array<{
  label: string;
  value: AccountAccessReason;
}> = [
  { label: "지급 실패 확인", value: "SETTLEMENT_WITHHOLDING_CHECK" },
  { label: "원천징수 확인", value: "SETTLEMENT_WITHHOLDING_CHECK" },
  { label: "회원 문의 답변", value: "CS_RESPONSE" },
];
