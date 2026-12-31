import type {
  RefundListParams,
  RefundListTab,
  RefundPeriod,
  RefundRouteFilter,
  RefundSort,
} from "@/features/refund/types";

export const REFUND_LIST_PATH = "/order/refund";
export const refundDetailPath = (refundTaskId: number) =>
  `${REFUND_LIST_PATH}/${refundTaskId}`;

export const REFUND_TAB_LABEL: Record<RefundListTab, string> = {
  TASK: "처리할 일",
  WAITING: "기다리는 중",
  DONE: "환불 완료",
  VOID: "환불 거절",
  ALL: "전체",
};
export const REFUND_TABS = Object.keys(
  REFUND_TAB_LABEL
) as Array<RefundListTab>;

/** 환불 사유 묶음 */
export const REFUND_ROUTE_OPTIONS: Array<{
  value: RefundRouteFilter;
  label: string;
}> = [
  { value: "", label: "사유 전체" },
  { value: "CANCEL", label: "취소" },
  { value: "RETURN", label: "반품" },
  { value: "RETURN_SHIPMENT", label: "반송" },
  { value: "EXCHANGE", label: "교환" },
  { value: "OPERATOR", label: "운영자가 보낸 환불" },
  { value: "FREIGHT", label: "배송비 돌려줌" },
];

/** 처리한 날 — 서버는 지금부터 며칠 전까지로 센다 */
export const REFUND_PERIODS: Array<{
  value: RefundPeriod;
  label: string;
  days: number;
}> = [
  { value: "DAY", label: "최근 24시간", days: 1 },
  { value: "WEEK", label: "최근 7일", days: 7 },
  { value: "MONTH", label: "최근 1개월", days: 30 },
  { value: "YEAR", label: "최근 1년", days: 365 },
];
/** 검색은 기간을 따지지 않는다 */
export const REFUND_ALL_DAYS = 3650;

export const REFUND_SORT_OPTIONS: Array<{ value: RefundSort; label: string }> =
  [
    { value: "LATEST", label: "최근 순" },
    { value: "AMOUNT_DESC", label: "금액 많은 순" },
  ];

/** 비어 있는 값은 `resolveRefundParams`가 들어온 경로에 맞춰 채운다 */
export const REFUND_LIST_DEFAULTS: RefundListParams = {
  tab: "",
  route: "",
  brand: "",
  period: "",
  sort: "",
  keyword: "",
  userId: "",
  page: 1,
  size: 20,
};
