import type { MetricsBreakdown, MetricsTab } from "@/features/metrics/types";

/** 왼쪽 목록의 숫자 18개(시안 21 rev.12) */
export type MetricId =
  | "gmv"
  | "ord"
  | "med"
  | "clm"
  | "run"
  | "hit"
  | "roi"
  | "inf"
  | "brd"
  | "ri"
  | "rb"
  | "con"
  | "new"
  | "buy"
  | "join"
  | "rep"
  | "fol"
  | "due";

export interface MetricDefinition {
  name: string;
  unit: string;
  /** 세는 법 — 이름 옆 한 줄 */
  rule: string;
  /**
   * 서버의 세는 법이 시안과 아직 다른 숫자(AI-16) — 시안 문구를 적으면 거짓이 되므로 서버가 준 설명을 적는다
   */
  usesServerRule?: boolean;
  /** 서버 응답의 지표 키. 계약 성립은 표에 없고 그래프 합계로만 온다 */
  serverKey: string | null;
  isRate?: boolean;
  /** 오르면 나쁜 숫자 */
  isBadWhenUp?: boolean;
  /** 증감을 %로 함께 적는 숫자 */
  hasPercent?: boolean;
  /** 「N 중 M」 — {d} 전체 · {n} 해당 */
  countText?: string;
}

export const METRICS: Record<MetricId, MetricDefinition> = {
  gmv: {
    name: "거래액",
    unit: "원",
    rule: "결제한 날 기준 · 취소한 주문도 포함",
    serverKey: "GMV",
    hasPercent: true,
  },
  ord: {
    name: "주문",
    unit: "건",
    rule: "결제한 날 기준 · 취소한 주문도 포함",
    serverKey: "ORDERS",
    hasPercent: true,
  },
  med: {
    name: "공구당 거래액",
    unit: "원",
    rule: "판매한 공구를 거래액 순으로 놓았을 때 가운데 값",
    serverKey: "GMV_MEDIAN",
    hasPercent: true,
  },
  clm: {
    name: "반품·교환율",
    unit: "%",
    rule: "반품·교환 신청 ÷ 배송완료",
    serverKey: "RETURN_EXCHANGE_RATE",
    isRate: true,
    isBadWhenUp: true,
    countText: "{d}건 중 {n}건",
  },
  run: {
    name: "판매한 공구",
    unit: "건",
    rule: "기간 중 하루라도 판매한 공구",
    serverKey: "GROUP_BUYS_RUN",
  },
  hit: {
    name: "최소 물량 달성률",
    unit: "%",
    rule: "기간 중 종료된 공구만 · 취소 수량은 뺌",
    serverKey: "MIN_QUANTITY_RATE",
    isRate: true,
    countText: "종료된 공구 {d}건 중 {n}건",
  },
  roi: {
    name: "브랜드 ROI",
    unit: "배",
    rule: "거래액 ÷ (리워드 + 원고료(고정 지급)) · 기간 중 종료된 공구의 가운데 값",
    serverKey: "BRAND_ROI",
  },
  inf: {
    name: "판매한 인플루언서",
    unit: "명",
    rule: "기간 중 결제가 1건 이상 있는 공구 기준",
    serverKey: "ACTIVE_CREATORS",
  },
  brd: {
    name: "판매한 브랜드",
    unit: "곳",
    rule: "기간 중 결제가 1건 이상 있는 공구 기준",
    serverKey: "ACTIVE_BRANDS",
  },
  ri: {
    name: "인플루언서 재공구율",
    unit: "%",
    rule: "판매한 인플루언서 중 지금까지 공구를 두 번 이상 연 비율",
    usesServerRule: true,
    serverKey: "CREATOR_REGROUPBUY_RATE",
    isRate: true,
    countText: "{d} 중 {n}",
  },
  rb: {
    name: "브랜드 재계약률",
    unit: "%",
    rule: "계약한 브랜드 중 지금까지 두 번 이상 계약한 비율",
    usesServerRule: true,
    serverKey: "BRAND_RECONTRACT_RATE",
    isRate: true,
    countText: "{d}곳 중 {n}곳",
  },
  con: {
    name: "계약 성립",
    unit: "건",
    rule: "계약이 성립한 날 기준",
    serverKey: null,
  },
  new: {
    name: "신규 입점",
    unit: "건",
    rule: "입점을 승인한 날 기준",
    serverKey: "NEW_ONBOARDING",
  },
  buy: {
    name: "구매 소비자",
    unit: "명",
    rule: "한 번 이상 결제한 소비자 · 같은 사람은 한 번만",
    serverKey: "BUYERS",
    hasPercent: true,
  },
  join: {
    name: "신규 가입",
    unit: "명",
    rule: "가입한 날 기준",
    serverKey: "NEW_CONSUMERS",
    hasPercent: true,
  },
  rep: {
    name: "재구매율",
    unit: "%",
    rule: "구매 소비자 중 지금까지 두 번 이상 구매한 비율",
    usesServerRule: true,
    serverKey: "REPURCHASE_RATE",
    isRate: true,
    countText: "{d}명 중 {n}명",
  },
  fol: {
    name: "팔로워 구매율",
    unit: "%",
    rule: "결제하기 전에 팔로우한 소비자 ÷ 쇼룸 팔로워",
    serverKey: "FOLLOWER_CONVERSION",
    isRate: true,
    countText: "팔로워 {d}명 중 {n}명",
  },
  due: {
    name: "기한 안에 처리",
    unit: "%",
    rule: "기한이 있는 운영자 할 일",
    usesServerRule: true,
    serverKey: "SLA_RATE",
    isRate: true,
    countText: "{d}건 중 {n}건",
  },
};

export const METRIC_GROUPS: Array<{ label: string; ids: Array<MetricId> }> = [
  { label: "판매", ids: ["gmv", "ord", "med", "clm"] },
  { label: "공구", ids: ["run", "hit", "roi"] },
  {
    label: "브랜드 · 인플루언서",
    ids: ["inf", "brd", "ri", "rb", "con", "new"],
  },
  { label: "소비자", ids: ["buy", "join", "rep", "fol"] },
  { label: "운영", ids: ["due"] },
];

export const METRIC_IDS = METRIC_GROUPS.flatMap((group) => group.ids);

/** 화면을 그리는 데 필요한 서버 탭 — 이 순서로 하나씩 부른다 */
export const SERVER_TABS: Array<MetricsTab> = [
  "CORE",
  "SUPPLY",
  "GROUP_BUY",
  "DEMAND",
  "OPERATION",
];

/** 아래 표의 한 열 — source는 서버 표의 열 번호 */
export interface BreakdownColumn {
  header: string;
  source: number;
  width?: number;
  isText?: boolean;
}

export interface BreakdownSource {
  tab: MetricsTab;
  title: string;
  columns: Array<BreakdownColumn>;
  /** 굵게 적는 열(columns 번호) */
  boldIndex: number;
  /** 이 열이 「—」인 줄은 뺀다(종료된 공구만 등) */
  requiredSource?: number;
  /** 서버가 상위 5개만 준다 — 무엇의 순서인지 */
  topBy?: string;
}

const GROUP_BUY_NAME: Array<BreakdownColumn> = [
  { header: "공구", source: 0, isText: true },
  { header: "브랜드 × 인플루언서", source: 1, isText: true },
];

function saleTable(boldIndex: number): BreakdownSource {
  return {
    tab: "CORE",
    title: "공구별",
    columns: [
      ...GROUP_BUY_NAME,
      { header: "주문", source: 2, width: 72 },
      { header: "거래액", source: 3, width: 124 },
      { header: "반품·교환율", source: 4, width: 96 },
    ],
    boldIndex,
    topBy: "거래액",
  };
}

/** 숫자마다 아래 표 — 서버가 줄 수 있는 것만. 없는 숫자는 「준비 중」(AI-40) */
export const BREAKDOWNS: Partial<Record<MetricId, BreakdownSource>> = {
  gmv: saleTable(3),
  ord: saleTable(2),
  med: saleTable(3),
  clm: saleTable(4),
  run: {
    tab: "GROUP_BUY",
    title: "판매한 공구",
    columns: [...GROUP_BUY_NAME, { header: "거래액", source: 2, width: 124 }],
    boldIndex: -1,
    topBy: "거래액",
  },
  hit: {
    tab: "GROUP_BUY",
    title: "종료된 공구",
    columns: [
      ...GROUP_BUY_NAME,
      { header: "거래액", source: 2, width: 124 },
      { header: "달성률", source: 3, width: 128 },
    ],
    boldIndex: 3,
    requiredSource: 3,
    topBy: "거래액",
  },
  roi: {
    tab: "GROUP_BUY",
    title: "종료된 공구",
    columns: [
      ...GROUP_BUY_NAME,
      { header: "거래액", source: 2, width: 124 },
      { header: "ROI", source: 4, width: 80 },
    ],
    boldIndex: 3,
    requiredSource: 4,
    topBy: "거래액",
  },
  inf: {
    tab: "SUPPLY",
    title: "인플루언서별",
    columns: [
      { header: "인플루언서", source: 0, isText: true },
      { header: "공구", source: 1 },
      { header: "거래액", source: 2 },
    ],
    boldIndex: 2,
    topBy: "거래액",
  },
  ri: {
    tab: "SUPPLY",
    title: "인플루언서별",
    columns: [
      { header: "인플루언서", source: 0, isText: true },
      { header: "이 기간 공구", source: 1 },
      { header: "지금까지 연 공구", source: 3 },
    ],
    boldIndex: 2,
    topBy: "거래액",
  },
  buy: {
    tab: "DEMAND",
    title: "쇼룸별",
    columns: [
      { header: "쇼룸", source: 0, isText: true },
      { header: "팔로워", source: 1 },
      { header: "구매 소비자", source: 2 },
      { header: "팔로워 구매율", source: 3 },
    ],
    boldIndex: 2,
    topBy: "구매 소비자",
  },
  fol: {
    tab: "DEMAND",
    title: "쇼룸별",
    columns: [
      { header: "쇼룸", source: 0, isText: true },
      { header: "팔로워", source: 1 },
      { header: "구매 소비자", source: 2 },
      { header: "팔로워 구매율", source: 3 },
    ],
    boldIndex: 3,
    topBy: "구매 소비자",
  },
  due: {
    tab: "OPERATION",
    title: "할 일별",
    columns: [
      { header: "할 일", source: 0, isText: true },
      { header: "처리", source: 1, width: 72 },
      { header: "평균 걸린 시간", source: 2, width: 120 },
      { header: "기한 지나 처리", source: 3, width: 120 },
    ],
    boldIndex: -1,
    requiredSource: 1,
  },
};

/** 서버는 표마다 상위 5줄만 준다 */
export const SERVER_TOP_LIMIT = 5;

/** 표 제목 옆 — 상위 5개만 보인다는 사실을 숨기지 않는다 */
export function getTableNote(
  source: BreakdownSource,
  breakdown: MetricsBreakdown | null
) {
  return source.topBy && breakdown && breakdown.rows.length >= SERVER_TOP_LIMIT
    ? `${source.topBy} 상위 ${SERVER_TOP_LIMIT}개 · 전체 표는 준비 중`
    : "";
}
