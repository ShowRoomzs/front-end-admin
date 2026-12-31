import {
  REFUND_PERIODS,
  REFUND_ROUTE_OPTIONS,
  REFUND_SORT_OPTIONS,
  REFUND_TABS,
} from "@/features/refund/constants/params";
import type {
  RefundListParams,
  RefundListQuery,
  RefundListState,
} from "@/features/refund/types";

const pick = <T extends string>(
  value: string,
  options: Array<{ value: T }>,
  fallback: T
) => options.find((option) => option.value === value)?.value ?? fallback;

/** 주소에서 읽은 값을 바로잡고 빈 값을 채운다 — 모르는 값을 서버에 보내면 400이다 */
export function resolveRefundParams(params: RefundListParams): RefundListState {
  const userId = /^[1-9]\d*$/.test(params.userId) ? params.userId : "";
  // 옛 주소의 「집행 대기」 · 「실패」는 처리할 일이다
  const isOldTab = params.tab === "PENDING" || params.tab === "FAILED";
  return {
    tab:
      REFUND_TABS.find((tab) => tab === params.tab) ??
      (userId && !isOldTab ? "ALL" : "TASK"),
    route: pick(params.route, REFUND_ROUTE_OPTIONS, ""),
    brand: params.brand,
    period: pick(params.period, REFUND_PERIODS, userId ? "YEAR" : "MONTH"),
    sort: pick(params.sort, REFUND_SORT_OPTIONS, "LATEST"),
    keyword: params.keyword.trim(),
    userId,
    page: params.page,
    size: params.size,
  };
}

/** 화면 조건 → 환불 완료 목록 */
export function toDoneQuery(state: RefundListState): RefundListQuery {
  return {
    tab: "DONE",
    route: state.route || undefined,
    days: REFUND_PERIODS.find((item) => item.value === state.period)?.days,
    sort: state.sort,
    userId: state.userId ? Number(state.userId) : undefined,
    page: state.page,
    size: state.size,
  };
}
