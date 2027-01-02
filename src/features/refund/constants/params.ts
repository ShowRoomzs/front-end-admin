import type {
  RefundAccountReason,
  RefundListParams,
  RefundPeriod,
  RefundRouteFilter,
  RefundSort,
  RefundView,
} from "@/features/refund/types";

export const REFUND_LIST_PATH = "/order/refund";
export const refundDetailPath = (refundTaskId: number) =>
  `${REFUND_LIST_PATH}/${refundTaskId}`;

export const REFUND_TAB_LABEL: Record<RefundView, string> = {
  TODO: "처리할 일",
  WAITING: "기다리는 중",
  DONE: "환불 완료",
  REJECTED: "환불 거절",
  ALL: "전체",
};
export const REFUND_TABS = Object.keys(REFUND_TAB_LABEL) as Array<RefundView>;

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
  { value: "DELAY", label: "지연배상금" },
];

/** 처리한 날 */
export const REFUND_PERIODS: Array<{
  value: RefundPeriod;
  label: string;
  days: number;
}> = [
  { value: "DAY", label: "오늘", days: 0 },
  { value: "WEEK", label: "최근 7일", days: 7 },
  { value: "MONTH", label: "최근 1개월", days: 30 },
];
/** 소비자 한 사람의 환불은 기간을 따지지 않는다 — 비우면 서버가 최근 1개월만 준다 */
export const REFUND_ALL_FROM = "2026-01-01";

export const ACCOUNT_REASON_OPTIONS: Array<{
  value: RefundAccountReason;
  label: string;
}> = [
  { value: "HOLDER_MISMATCH", label: "예금주가 주문한 소비자와 다름" },
  { value: "ACCOUNT_INVALID", label: "계좌번호가 맞지 않음" },
  { value: "UNRECEIVABLE", label: "받을 수 없는 계좌" },
];

export const REFUND_SORT_OPTIONS: Array<{ value: RefundSort; label: string }> =
  [
    { value: "LATEST", label: "최근 순" },
    { value: "AMOUNT_DESC", label: "금액 많은 순" },
  ];

/** 비어 있는 값은 `resolveRefundParams`가 들어온 경로에 맞춰 채운다 */
export const REFUND_LIST_DEFAULTS: RefundListParams = {
  tab: "",
  route: "",
  marketId: "",
  period: "",
  sort: "",
  keyword: "",
  userId: "",
  page: 1,
  size: 20,
};
