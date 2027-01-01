import { todayInKst } from "@/common/utils/dueText";
import {
  ORDER_PAYMENT_METHODS,
  ORDER_PERIODS,
  ORDER_SORT_OPTIONS,
  ORDER_TABS,
  TAB_ONLY_OPTIONS,
  TAB_STATUS,
} from "@/features/order/constants/params";
import type {
  AdminOrderListQuery,
  AdminOrderSummaryQuery,
  OrderListParams,
  OrderListState,
  OrderListTab,
  OrderOnly,
  OrderTodoQuery,
} from "@/features/order/types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** 예전 주소의 탭 이름 */
const LEGACY_TAB: Record<string, OrderListTab> = { DELIVERY_ISSUE: "ISSUE" };

const toId = (value: string) => (/^[1-9]\d*$/.test(value) ? value : "");
const pick = <T extends string>(
  value: string,
  options: Array<T>,
  fallback: T
) => options.find((option) => option === value) ?? fallback;
const idOf = (value: string) => (value ? Number(value) : undefined);

/** 주소에서 읽은 값을 바로잡고 빈 값을 채운다 — 모르는 값을 서버에 보내면 400이다 */
export function resolveOrderParams(params: OrderListParams): OrderListState {
  const marketId = toId(params.marketId);
  const userId = toId(params.userId);
  const isCancelRequested = params.cancelRequested === "true";
  // 다른 화면에서 조건을 달고 왔으면 그 조건의 주문을 보여 준다
  const landing: OrderListTab = isCancelRequested
    ? "PREPARING"
    : marketId || userId
      ? "ALL"
      : "TASK";
  // 옛 「취소 요청」 진입은 취소 탭으로 왔다 — 아직 취소되지 않은 주문이라 상품준비중에서 본다
  const tab = isCancelRequested
    ? landing
    : pick(LEGACY_TAB[params.tab] ?? params.tab, ORDER_TABS, landing);
  const only = isCancelRequested ? "CANCEL_REQUESTED" : params.only;
  const onlyOptions = TAB_ONLY_OPTIONS[tab]?.options ?? [];

  return {
    tab,
    keyword: params.keyword.trim(),
    period: pick(
      params.period,
      ORDER_PERIODS.map((item) => item.value),
      userId ? "ALL" : "MONTH"
    ),
    from: DATE_PATTERN.test(params.from) ? params.from : "",
    to: DATE_PATTERN.test(params.to) ? params.to : "",
    marketId,
    // 공구는 브랜드에 딸려 있다
    groupBuyId: marketId ? toId(params.groupBuyId) : "",
    creatorId: toId(params.creatorId),
    paymentMethod:
      ORDER_PAYMENT_METHODS.find((item) => item.value === params.paymentMethod)
        ?.value ?? "",
    only: onlyOptions.find((item) => item.value === only)?.value ?? "",
    sort: pick(
      params.sort,
      ORDER_SORT_OPTIONS.map((item) => item.value),
      "PAID_DESC"
    ),
    userId,
    page: params.page,
    size: params.size,
  };
}

/** 결제일 조건 → yyyy-MM-dd(한국 날짜). 전체 기간이면 비운다 */
function periodRange(state: OrderListState) {
  if (state.period === "ALL") return {};
  if (state.period === "CUSTOM") {
    return { from: state.from || undefined, to: state.to || undefined };
  }
  const days =
    ORDER_PERIODS.find((item) => item.value === state.period)?.days ?? 30;
  const today = todayInKst();
  return {
    from: today.subtract(days, "day").format("YYYY-MM-DD"),
    to: today.format("YYYY-MM-DD"),
  };
}

/** 모든 칸에 걸리는 조건 */
export function toFilterQuery(state: OrderListState): AdminOrderSummaryQuery {
  return {
    marketId: idOf(state.marketId),
    groupBuyId: idOf(state.groupBuyId),
    creatorId: idOf(state.creatorId),
    userId: idOf(state.userId),
    paymentMethod: state.paymentMethod || undefined,
  };
}

/** 처리할 일에 걸리는 조건 — 소비자 · 결제수단으로는 좁히지 않는다 */
export function toTodoQuery(state: OrderListState): OrderTodoQuery {
  const { marketId, groupBuyId, creatorId } = toFilterQuery(state);
  return { marketId, groupBuyId, creatorId };
}

/** 상태 칸의 건수 — 고른 결제일 안에서 센다 */
export function toSummaryQuery(state: OrderListState): AdminOrderSummaryQuery {
  return { ...toFilterQuery(state), ...periodRange(state) };
}

function onlyQuery(only: OrderOnly): Partial<AdminOrderListQuery> {
  switch (only) {
    case "CANCEL_REQUESTED":
      // 요청은 신규 주문에도 걸려 있을 수 있어 상태로 좁히지 않는다
      return { cancelRequested: true, status: undefined };
    case "SHIP_OVERDUE":
      // 신규 주문도 늦을 수 있다
      return { shipOverdue: true, status: undefined };
    case "CONSUMER":
    case "REQUEST_APPROVED":
    case "SELLER_DIRECT":
      return { cancelType: only };
    case "RETURNING":
      return { status: "RETURNING" };
    case "PICKUP_UNCONFIRMED":
    case "STALLED":
      return { trackingAlert: only };
    default:
      return {};
  }
}

/** 화면 조건 → `GET /v1/admin/orders`. 배송 이상은 결제일과 상관없이 전부, 오래된 순 */
export function toListQuery(state: OrderListState): AdminOrderListQuery {
  const { tab, page, size } = state;
  if (tab === "ISSUE") {
    return {
      ...toFilterQuery(state),
      tab: "DELIVERY_ISSUE",
      sort: "ISSUE_OLDEST",
      page,
      size,
      ...onlyQuery(state.only),
    };
  }
  return {
    ...toSummaryQuery(state),
    tab: "ALL",
    status: TAB_STATUS[tab],
    sort: state.sort,
    page,
    size,
    ...onlyQuery(state.only),
  };
}
