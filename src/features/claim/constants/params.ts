import type {
  ClaimListParams,
  ClaimListTab,
  ClaimOutcomeCode,
  ClaimPeriod,
  ClaimReason,
  ClaimRejectLegalBasis,
  ClaimRejectReason,
  ClaimReshipReason,
  ClaimSort,
  ClaimType,
  InspectDraft,
} from "@/features/claim/types";

export const CLAIM_LIST_PATH = "/order/claim";
export const claimDetailPath = (claimId: number) =>
  `${CLAIM_LIST_PATH}/${claimId}`;

/** 끝난 결과 · 보내는 사유 — 시안의 이름. 없는 것은 서버가 준 이름을 그대로 쓴다 */
export const CLAIM_OUTCOME_LABEL: Partial<Record<ClaimOutcomeCode, string>> = {
  REJECTED: "반려 확정",
};
export const RESHIP_REASON_LABEL: Record<ClaimReshipReason, string> = {
  EXCHANGE: "검수 통과 · 새 상품",
  REJECT_RETURN: "검수 반려 · 원래 상품",
};
/** 반려의 법적 근거 — [조항, 풀어 쓴 뜻] */
export const LEGAL_BASIS_TEXT: Partial<
  Record<ClaimRejectLegalBasis, [string, string]>
> = {
  ART17_1: ["전자상거래법 제17조 1항", "반품할 수 있는 기간이 지났을 때"],
  ART17_2_2: [
    "전자상거래법 제17조 2항 2호",
    "사용해서 가치가 뚜렷이 줄었을 때",
  ],
};

/** 단계 6가지는 파트너센터 탭과 같다 */
export const CLAIM_TAB_LABEL: Record<ClaimListTab, string> = {
  TASK: "처리할 일",
  COLLECT_WAIT: "회수 대기",
  COLLECTING: "회수 중",
  INSPECTION: "입고·검수",
  RESHIP: "재발송",
  REJECT_HOLD: "반려 보류",
  DONE: "완료",
  ALL: "전체",
};
export const CLAIM_TABS = Object.keys(CLAIM_TAB_LABEL) as Array<ClaimListTab>;

export const CLAIM_TYPE_OPTIONS: Array<{
  value: "" | ClaimType;
  label: string;
}> = [
  { value: "", label: "유형 전체" },
  { value: "RETURN", label: "반품" },
  { value: "EXCHANGE", label: "교환" },
];

/** 사유(`ClaimReason`) */
export const CLAIM_REASON_OPTIONS: Array<{
  value: "" | ClaimReason;
  label: string;
}> = [
  { value: "", label: "사유 전체" },
  { value: "CHANGE_OF_MIND", label: "단순 변심" },
  { value: "ORDER_MISTAKE", label: "주문 실수" },
  { value: "SIZE_MISMATCH", label: "사이즈가 맞지 않음" },
  { value: "DAMAGED_OR_DEFECTIVE", label: "배송 상품 파손 및 불량" },
  { value: "WRONG_OR_LATE_DELIVERY", label: "오배송 및 배송 지연" },
  { value: "OTHER", label: "기타" },
];

export const CLAIM_SORT_OPTIONS: Array<{ value: ClaimSort; label: string }> = [
  { value: "REQUESTED_DESC", label: "최근 신청한 순" },
  { value: "ELAPSED_ASC", label: "오래된 순" },
];
/** 진행 중인 단계 — 기한 가까운 순으로만 줄 세운다(시안 A2-b) */
export const CLAIM_DUE_TABS: ReadonlyArray<ClaimListTab> = [
  "COLLECT_WAIT",
  "COLLECTING",
  "INSPECTION",
  "RESHIP",
  "REJECT_HOLD",
];
export const CLAIM_DUE_SORT: { value: ClaimSort; label: string } = {
  value: "DUE_ASC",
  label: "기한 가까운 순",
};

/**
 * 검수 기한이 지나면 — 반품은 시스템이 승인해 바로 환불하고(서버 배치, 매시 10분),
 * 교환은 자동 승인이 없어 알림에 답이 없으면 운영자가 환불한다
 */
export const INSPECT_NEXT_LABEL: Record<ClaimType, string> = {
  RETURN: "자동 승인",
  EXCHANGE: "자동 알림 3회 뒤 운영자 환불",
};

/** 검수 반려 사유 — 서버가 지금 받는 것만(파트너센터와 같다) */
export const CLAIM_REJECT_REASONS: Array<{
  value: ClaimRejectReason;
  label: string;
}> = [
  { value: "USED", label: "개봉·사용 흔적" },
  { value: "PRODUCT_MISMATCH", label: "상품 불일치" },
  { value: "PERIOD_EXPIRED", label: "기간 경과" },
  { value: "ETC", label: "기타" },
];
export const EMPTY_INSPECT: InspectDraft = {
  result: null,
  reasonCode: "",
  photos: [],
  message: "",
};
/** 탈퇴 브랜드 검수의 [반려] — 서버가 운영자의 CLAIM 사진을 받지 않아 막아 둔다. 받기 시작하면 true로 연다 */
export const IS_OPERATOR_REJECT_OPEN: boolean = false;
export const REJECT_PHOTO_MAX = 5;
export const REJECT_PHOTO_MAX_BYTES = 10 * 1024 * 1024;

/** 기한이 지난 신청만 볼 수 있는 칸 */
export const CLAIM_OVERDUE_LABEL: Partial<Record<ClaimListTab, string>> = {
  INSPECTION: "검수 기한 지남",
  RESHIP: "재발송 기한 지남",
};

/** 서버가 한 번에 볼 수 있는 가장 긴 신청일 범위 */
export const CLAIM_MAX_DAYS = 365;

export const CLAIM_PERIODS: Array<{
  value: ClaimPeriod;
  label: string;
  days: number;
}> = [
  { value: "WEEK", label: "최근 7일", days: 7 },
  { value: "MONTH", label: "최근 1개월", days: 30 },
  { value: "QUARTER", label: "최근 3개월", days: 90 },
  { value: "YEAR", label: "최근 1년", days: CLAIM_MAX_DAYS },
];

export const CLAIM_LIST_DEFAULTS: ClaimListParams = {
  tab: "",
  type: "",
  reason: "",
  marketId: "",
  period: "",
  sort: "",
  keyword: "",
  userId: "",
  openOnly: "",
  overdue: "",
  claimId: "",
  page: 1,
  size: 20,
};
