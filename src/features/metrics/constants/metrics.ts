import type { MetricKey, MetricsTableBy } from "@/features/metrics/types";

/** 왼쪽 목록(시안 21) — 숫자가 오기 전에도 이름은 보인다 */
export const METRIC_GROUPS: Array<{
  label: string;
  metrics: Array<{ key: MetricKey; label: string }>;
}> = [
  {
    label: "판매",
    metrics: [
      { key: "GMV", label: "거래액" },
      { key: "ORDERS", label: "주문" },
      { key: "GMV_MEDIAN", label: "공구당 거래액" },
      { key: "RETURN_EXCHANGE_RATE", label: "반품·교환율" },
    ],
  },
  {
    label: "공구",
    metrics: [
      { key: "GROUP_BUYS_RUN", label: "판매한 공구" },
      { key: "MIN_QUANTITY_RATE", label: "최소 물량 달성률" },
      { key: "BRAND_ROI", label: "브랜드 ROI" },
    ],
  },
  {
    label: "브랜드 · 인플루언서",
    metrics: [
      { key: "ACTIVE_CREATORS", label: "판매한 인플루언서" },
      { key: "ACTIVE_BRANDS", label: "판매한 브랜드" },
      { key: "CREATOR_REGROUPBUY_RATE", label: "인플루언서 재공구율" },
      { key: "BRAND_RECONTRACT_RATE", label: "브랜드 재계약률" },
      { key: "CONTRACTS_ESTABLISHED", label: "계약 성립" },
      { key: "NEW_ONBOARDING", label: "신규 입점" },
    ],
  },
  {
    label: "소비자",
    metrics: [
      { key: "BUYERS", label: "구매 소비자" },
      { key: "NEW_CONSUMERS", label: "신규 가입" },
      { key: "REPURCHASE_RATE", label: "재구매율" },
      { key: "FOLLOWER_CONVERSION", label: "팔로워 구매율" },
    ],
  },
  {
    label: "운영",
    metrics: [{ key: "ON_TIME_RATE", label: "기한 안에 처리" }],
  },
];

export const METRICS = METRIC_GROUPS.flatMap((group) => group.metrics);

/** 비율 옆 「N건 중 M건」 — {d} 전체 · {n} 해당 */
export const PART_TEXT: Partial<Record<MetricKey, string>> = {
  RETURN_EXCHANGE_RATE: "{d}건 중 {n}건",
  MIN_QUANTITY_RATE: "종료된 공구 {d}건 중 {n}건",
  CREATOR_REGROUPBUY_RATE: "{d}명 중 {n}명",
  BRAND_RECONTRACT_RATE: "{d}곳 중 {n}곳",
  REPURCHASE_RATE: "{d}명 중 {n}명",
  FOLLOWER_CONVERSION: "팔로워 {d}명 중 {n}명",
  ON_TIME_RATE: "{d}건 중 {n}건",
};

/** 증감을 %로도 적는 숫자 */
export const PERCENT_METRICS: ReadonlyArray<MetricKey> = [
  "GMV",
  "ORDERS",
  "GMV_MEDIAN",
  "BUYERS",
  "NEW_CONSUMERS",
];

/** 표를 공구별 · 브랜드별 · 인플루언서별로 바꿔 보는 숫자 */
export const CHOICE_METRICS: ReadonlyArray<MetricKey> = [
  "GMV",
  "ORDERS",
  "RETURN_EXCHANGE_RATE",
];

export const TABLE_BY_OPTIONS: Array<{ value: MetricsTableBy; label: string }> =
  [
    { value: "GROUP_BUY", label: "공구별" },
    { value: "BRAND", label: "브랜드별" },
    { value: "CREATOR", label: "인플루언서별" },
  ];

export const TARGET_PATH: Record<MetricsTableBy, string> = {
  GROUP_BUY: "/group-buy",
  BRAND: "/market/list",
  CREATOR: "/showroom/list",
};

/** 하나라도 있으면 서비스를 연 기간이다 */
export const ACTIVITY_METRICS: ReadonlyArray<MetricKey> = [
  "ORDERS",
  "NEW_CONSUMERS",
  "CONTRACTS_ESTABLISHED",
  "NEW_ONBOARDING",
];
