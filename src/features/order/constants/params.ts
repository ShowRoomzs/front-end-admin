import type {
  AdminOrderSort,
  FulfillmentStatus,
  OrderListParams,
  OrderListTab,
  OrderOnly,
  OrderPeriod,
  PaymentMethod,
} from "@/features/order/types";

/** 라우터가 이 경로로 주문 관리를 연다 */
export const ORDER_LIST_PATH = "/order/list";
export const orderDetailPath = (orderId: number) =>
  `${ORDER_LIST_PATH}/${orderId}`;
/** 같은 공구 · 같은 기한의 늦은 주문을 한꺼번에 처리하는 화면 */
export const ORDER_BULK_PATH = `${ORDER_LIST_PATH}/shipments`;

/** 다른 메뉴의 상세 */
export const brandPath = (marketId: number) => `/market/list/${marketId}`;
export const groupBuyPath = (groupBuyId: number) => `/group-buy/${groupBuyId}`;
export const creatorPath = (creatorId: number) => `/showroom/list/${creatorId}`;
export const consumerPath = (userId: number) => `/member/list/${userId}`;
export const inquiryPath = (inquiryId: number) =>
  `/support/inquiry/${inquiryId}`;
export const settlementPath = (settlementId: number) =>
  `/settlement/group-buy/${settlementId}`;

export const ORDER_TAB_LABEL: Record<OrderListTab, string> = {
  TASK: "처리할 일",
  ISSUE: "배송 이상",
  NEW: "신규",
  PREPARING: "상품준비중",
  SHIPPING: "배송중",
  DELIVERED: "배송완료",
  CONFIRMED: "구매확정",
  CANCEL: "취소",
  ALL: "전체",
};
export const ORDER_TABS = Object.keys(ORDER_TAB_LABEL) as Array<OrderListTab>;

/** 상태 칸 → 서버 상태 */
export const TAB_STATUS: Partial<
  Record<OrderListTab, Exclude<FulfillmentStatus, "PENDING">>
> = {
  NEW: "NEW",
  PREPARING: "PREPARING",
  SHIPPING: "SHIPPING",
  DELIVERED: "DELIVERED",
  CONFIRMED: "CONFIRMED",
  CANCEL: "CANCELLED",
};

/** 그 칸에만 있는 상세 조건 */
export const TAB_ONLY_OPTIONS: Partial<
  Record<
    OrderListTab,
    {
      label: string;
      options: Array<{ value: Exclude<OrderOnly, "">; label: string }>;
    }
  >
> = {
  ISSUE: {
    label: "이상 유형",
    options: [
      { value: "PICKUP_UNCONFIRMED", label: "택배 수거 확인 필요" },
      { value: "STALLED", label: "배송 조회 멈춤" },
      { value: "RETURNING", label: "반송 중" },
    ],
  },
  PREPARING: {
    label: "확인할 것",
    options: [
      { value: "SHIP_OVERDUE", label: "발송 기한 지남" },
      { value: "CANCEL_REQUESTED", label: "취소 요청 중" },
    ],
  },
  SHIPPING: {
    label: "반송",
    options: [{ value: "RETURNING", label: "반송 중만" }],
  },
  CANCEL: {
    label: "취소 종류",
    options: [
      { value: "CONSUMER", label: "소비자 취소" },
      { value: "REQUEST_APPROVED", label: "취소 요청 승인" },
      { value: "SELLER_DIRECT", label: "운영자 취소" },
    ],
  },
};

export const ORDER_PAYMENT_METHODS: Array<{
  value: PaymentMethod;
  label: string;
}> = [
  { value: "CARD", label: "카드" },
  { value: "EASY_PAY", label: "간편결제" },
];

export const ORDER_PERIODS: Array<{
  value: OrderPeriod;
  label: string;
  /** 오늘 기준으로 며칠 전부터 */
  days?: number;
}> = [
  { value: "TODAY", label: "오늘", days: 0 },
  { value: "WEEK", label: "최근 7일", days: 7 },
  { value: "MONTH", label: "최근 1개월", days: 30 },
  { value: "QUARTER", label: "최근 3개월", days: 90 },
  { value: "ALL", label: "전체 기간" },
  { value: "CUSTOM", label: "직접 입력" },
];

export const ORDER_SORT_OPTIONS: Array<{
  value: AdminOrderSort;
  label: string;
}> = [
  { value: "PAID_DESC", label: "결제 일시 최신순" },
  { value: "PAID_ASC", label: "결제 일시 오래된순" },
  { value: "AMOUNT_DESC", label: "결제 금액 높은순" },
];

/** 비어 있는 값은 `resolveOrderParams`가 들어온 경로에 맞춰 채운다 */
export const ORDER_LIST_DEFAULTS: OrderListParams = {
  tab: "",
  keyword: "",
  period: "",
  from: "",
  to: "",
  marketId: "",
  groupBuyId: "",
  creatorId: "",
  paymentMethod: "",
  only: "",
  sort: "",
  userId: "",
  cancelRequested: "",
  orderId: "",
  page: 1,
  size: 20,
};
