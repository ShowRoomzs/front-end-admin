/*
  운영 지표 — 백엔드 AdminMetricsDto와 1:1.
  날짜(from · to …)는 전부 한국 날짜(yyyy-MM-dd)이고 시작 · 끝을 모두 포함한다. asOf만 UTC 순간이다.
*/

export type MetricKey =
  | "GMV"
  | "ORDERS"
  | "GMV_MEDIAN"
  | "RETURN_EXCHANGE_RATE"
  | "GROUP_BUYS_RUN"
  | "MIN_QUANTITY_RATE"
  | "BRAND_ROI"
  | "ACTIVE_CREATORS"
  | "ACTIVE_BRANDS"
  | "CREATOR_REGROUPBUY_RATE"
  | "BRAND_RECONTRACT_RATE"
  | "CONTRACTS_ESTABLISHED"
  | "NEW_ONBOARDING"
  | "BUYERS"
  | "NEW_CONSUMERS"
  | "REPURCHASE_RATE"
  | "FOLLOWER_CONVERSION"
  | "ON_TIME_RATE";

export type MetricsPeriodType = "WEEK" | "MONTH" | "QUARTER" | "YEAR";

/** 기간 파라미터 — 직접 선택은 최대 1년 */
export type MetricsPeriodParams =
  | { periodType: MetricsPeriodType; date: string }
  | { periodType: "CUSTOM"; from: string; to: string };

export type MetricsUnit =
  | "DAY"
  | "WEEK"
  | "MONTH"
  | "RECENT_WEEKS"
  | "CUMULATIVE";

/** 거래액 · 주문 · 반품·교환율 표의 줄 기준 */
export type MetricsTableBy = "GROUP_BUY" | "BRAND" | "CREATOR";

export interface MetricsPeriod {
  from: string;
  /** 센 마지막 날 — 진행 중인 기간은 어제, 비교 기간은 견주는 마지막 날 */
  to: string;
  /** 달력에서 그 기간의 마지막 날 */
  fullTo: string;
  /** to가 fullTo보다 앞이다 */
  partial: boolean;
  /** 비교 기간은 「8월」 · 「앞 주」 · 「앞 27일」 */
  label: string;
}

export interface MetricFigure {
  /** 계산할 수 없으면 null */
  value: number | null;
  /** 비율의 해당 · 전체 */
  numerator: number | null;
  denominator: number | null;
  /** 값에 딸린 숫자 — 그 지표의 것만 온다 */
  detail: {
    /** 거래액 — 예상 수수료 */
    expectedFee: number | null;
    /** 반품·교환율 — 브랜드 책임 반품 */
    brandFaultReturns: number | null;
    /** 판매한 공구 — 판매 중 · 종료 */
    selling: number | null;
    ended: number | null;
    /** 신규 입점 — 브랜드 · 인플루언서 */
    brands: number | null;
    creators: number | null;
  } | null;
}

export interface Metric {
  key: MetricKey;
  label: string;
  /** 세는 법 한 줄 */
  definition: string;
  valueType: "COUNT" | "AMOUNT" | "RATE" | "RATIO";
  unit: string;
  current: MetricFigure;
  /** 견줄 앞 기간이 없으면 null */
  previous: MetricFigure | null;
  /** 차이 — 비율은 %p */
  delta: number | null;
  /** 차이(%) — 적지 않는 지표 · 앞 기간이 작으면 null */
  deltaPercent: number | null;
  /** BAD만 빨간 글자 */
  deltaKind: "GOOD" | "BAD" | "NEUTRAL";
}

/** GET /v1/admin/metrics */
export interface AdminMetrics {
  period: MetricsPeriod;
  /** 서비스를 열기 전이면 null */
  compare: MetricsPeriod | null;
  /** 정하지 않았으면 null */
  serviceOpenDate: string | null;
  /** 숫자 18개 — 왼쪽 목록 순서 */
  metrics: Array<Metric>;
}

export interface MetricsPoint {
  /** 막대를 눌렀을 때 표 조회의 bucket */
  from: string;
  to: string;
  /** 「09.01」 · 「09.01 ~ 06」 · 「9월」 */
  label: string;
  /** 아직 오지 않은 막대는 null */
  figure: MetricFigure | null;
  /** 아직 다 지나지 않은 막대 */
  partial: boolean;
  /** 최근 8주에서 고른 주만 true */
  inPeriod: boolean;
}

/** GET /v1/admin/metrics/{key}/chart */
export interface MetricsChart {
  unit: MetricsUnit;
  /** 맨 앞이 기본 */
  units: Array<{ unit: MetricsUnit; label: string }>;
  points: Array<MetricsPoint>;
  /** 회색 선 — i번째가 points[i]와 짝. 일별은 더 길 수 있고, 앞 기간에 없는 날짜는 null */
  previousPoints: Array<MetricsPoint | null>;
}

/** GET /v1/admin/metrics/{key}/table */
export interface MetricsTable {
  title: string;
  /** 줄을 누르면 가는 상세 */
  targetType: MetricsTableBy | null;
  /** 증감 열은 뺀 열 이름 */
  columns: Array<string>;
  /** 굵게 적는 열 */
  highlight: number | null;
  deltaColumn: {
    label: string;
    valueType: "COUNT" | "AMOUNT" | "RATE";
    unit: string;
  } | null;
  rows: Array<{
    targetId: number | null;
    cells: Array<string>;
    /** 계산할 수 없으면 null */
    delta: number | null;
  }>;
}
