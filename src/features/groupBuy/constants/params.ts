import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import type {
  EmergencySuspensionReason,
  PostHideReason,
  PostRejectReason,
  SuspensionReasonClause,
  SuspensionWithdrawReason,
} from "@/features/groupBuy/types";

export const GROUP_BUY_LIST_PATH = "/group-buy";

/** 정산 관리 · 공구 정산 — 보류 해제·이체는 그 화면 소관이다 */
export const SETTLEMENT_PATH = "/settlement/group-buy";

export const PRODUCT_INQUIRY_PATH = "/support/product-inquiry";
export const ORDER_PATH = "/order/list";

export const GROUP_BUY_QUERY_KEYS = {
  LIST: "adminGroupBuyList",
  SUMMARY: "adminGroupBuySummary",
  DETAIL: "adminGroupBuyDetail",
  NOTICE_OPTIONS: "adminGroupBuyNoticeOptions",
  POST_REVISIONS: "adminGroupBuyPostRevisions",
} as const;

/** 처리할 일 · 시작 전 · 판매 중 · 종료 */
export type GroupBuyListTab = "task" | "before" | "selling" | "closed";

export interface GroupBuyListState {
  tab: GroupBuyListTab;
  keyword: string;
  page: number;
  size: number;
}

export const GROUP_BUY_LIST_DEFAULTS: GroupBuyListState = {
  tab: "task",
  keyword: "",
  page: 1,
  size: 20,
};

/** 서버 목록을 한 번에 받는 개수 */
export const GROUP_BUY_SERVER_MAX_SIZE = 50;

/** 판매 금액 많은 순은 서버 목록에 금액이 없어 아직 고를 수 없다(AG-27) */
const BY_AMOUNT = {
  value: "amount",
  label: "판매 금액 많은 순",
  disabled: true,
};

export const GROUP_BUY_SORT: Record<
  GroupBuyListTab,
  Array<PanelSelectOption<string>>
> = {
  task: [{ value: "", label: "기한 가까운 순" }],
  before: [{ value: "", label: "시작일 빠른 순" }],
  selling: [{ value: "", label: "종료일 빠른 순" }, BY_AMOUNT],
  closed: [{ value: "", label: "최근 순" }, BY_AMOUNT],
};

/** 판매 값은 보이는 줄마다 상세를 받아 채우므로 100개씩은 막는다(AG-27) */
export const GROUP_BUY_SALES_SIZES: Array<PanelSelectOption<number>> = [
  { value: 20, label: "20개씩" },
  { value: 50, label: "50개씩" },
  { value: 100, label: "100개씩", disabled: true },
];

/** 서버 @Size */
export const DECISION_MAX = 1000;
export const NOTICE_MAX = 2000;

/** GNB 배지·조치 큐 폴링 간격 — 계약 관리와 같은 주기 */
export const GROUP_BUY_SUMMARY_POLL_INTERVAL = 30_000;

/** 시안 M1 반려 사유 7종 — 서버 GroupBuyPostRejectReason */
export const REJECT_REASON_OPTIONS: Array<{
  code: PostRejectReason;
  label: string;
}> = [
  { code: "AD_EFFECT_ASSERTION", label: "표시광고법 위반 문구 · 효과 단정" },
  {
    code: "AD_MEDICAL_CLAIM",
    label: "표시광고법 위반 문구 · 의료적 효능 표현",
  },
  {
    code: "AD_SUPERLATIVE",
    label: "표시광고법 위반 문구 · 최저가 · 최상급 표현",
  },
  { code: "CONTRACT_PRODUCT_MISMATCH", label: "계약과 다른 상품 구성" },
  { code: "CONTRACT_PRICE_MISMATCH", label: "계약과 다른 가격 표기" },
  { code: "DISCLOSURE_DAMAGED", label: "대가관계 표시 훼손" },
  { code: "ETC", label: "기타(직접 입력)" },
];

/** 시안 M5 노출 중지 사유 7종 — 서버 GroupBuyPostHideReason(이름은 서버 그대로) */
export const HIDE_REASON_OPTIONS: Array<{
  code: PostHideReason;
  label: string;
}> = [
  { code: "AD_EFFECT_ASSERTION", label: "표시광고법 위반 문구 · 효과 단정" },
  {
    code: "AD_MEDICAL_CLAIM",
    label: "표시광고법 위반 문구 · 의료적 효능 표현",
  },
  {
    code: "AD_SUPERLATIVE",
    label: "표시광고법 위반 문구 · 최저가 · 최상급 표현",
  },
  { code: "DISCLOSURE_DAMAGED", label: "대가관계 표시 훼손" },
  { code: "CONTRACT_MISMATCH", label: "계약과 다른 상품 · 가격 기재" },
  { code: "FALSE_INFORMATION", label: "사실과 다른 정보" },
  { code: "ETC", label: "기타(직접 입력)" },
];

/** 중단 예고 사유 — 파트너 이용약관 제17조① 1 ~ 4호(기타 없음) */
export const CLAUSE_OPTIONS: Array<{
  code: SuspensionReasonClause;
  label: string;
}> = [
  {
    code: "ART17_1_LAW",
    label: "1호 · 법령 위반(화장품법 · 표시광고법 · 전자상거래법 등)",
  },
  {
    code: "ART17_2_IP_DEFECT",
    label: "2호 · 지식재산권 침해 또는 상품의 중대한 하자 · 위해성",
  },
  {
    code: "ART17_3_BREACH",
    label: "3호 · 공급불능 또는 약관 · 계약서상 중대한 의무 불이행",
  },
  {
    code: "ART17_4_DISPUTE",
    label: "4호 · 분쟁 심화로 거래 이행 불가 또는 플랫폼 신용 · 명예 훼손",
  },
];

/** 시안 M4 긴급 사유 3종 — 제17조③(기타 없음) */
export const EMERGENCY_OPTIONS: Array<{
  code: EmergencySuspensionReason;
  label: string;
}> = [
  { code: "CONSUMER_HARM", label: "소비자 위해 방지" },
  { code: "AUTHORITY_ORDER", label: "행정 · 사법기관의 명령" },
  { code: "DAMAGE_SURGE", label: "피해 급증 우려" },
];

/** 시안 M7 철회 사유 — 서버 SuspensionWithdrawReason */
export const WITHDRAW_OPTIONS: Array<{
  code: SuspensionWithdrawReason;
  label: string;
}> = [
  { code: "RECTIFIED", label: "지적한 내용을 모두 고침" },
  { code: "NOT_A_VIOLATION", label: "사실관계 오인 · 위반이 아님" },
  { code: "NOT_BRAND_FAULT", label: "브랜드의 잘못이 아님" },
  { code: "ETC", label: "기타(직접 입력)" },
];

/** 상세에 적는 짧은 이름 */
export const CLAUSE_SHORT: Record<SuspensionReasonClause, string> = {
  ART17_1_LAW: "1호 · 법령 위반",
  ART17_2_IP_DEFECT: "2호 · 지식재산권 침해 또는 상품 하자",
  ART17_3_BREACH: "3호 · 중대한 의무 위반",
  ART17_4_DISPUTE: "4호 · 분쟁 심화 또는 신용 훼손",
};

/** 시안 `.msel` — 선으로 그린 갈매기표(10×6 · 오른쪽 10px). 툴바 셀렉트는 공용 `MODAL_SELECT_CHEVRON_STYLE`을 쓴다 */
export const MODAL_SELECT_CHEVRON_STYLE = {
  backgroundImage:
    "url(\"data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6' fill='none'%3E%3Cpath d='M1 1L5 5L9 1' stroke='%235B5F68' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
};
