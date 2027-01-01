import { todayInKst } from "@/common/utils/dueText";
import {
  REFUND_ALL_FROM,
  REFUND_PERIODS,
  REFUND_ROUTE_OPTIONS,
  REFUND_SORT_OPTIONS,
  REFUND_TABS,
} from "@/features/refund/constants/params";
import type {
  RefundFilterQuery,
  RefundListParams,
  RefundListQuery,
  RefundListState,
  RefundView,
} from "@/features/refund/types";

/** 예전 주소의 탭 이름 */
const LEGACY_TAB: Record<string, RefundView> = {
  TASK: "TODO",
  PENDING: "TODO",
  FAILED: "TODO",
  VOID: "REJECTED",
};
const toId = (value: string) => (/^[1-9]\d*$/.test(value) ? value : "");

const pick = <T extends string>(
  value: string,
  options: Array<{ value: T }>,
  fallback: T
) => options.find((option) => option.value === value)?.value ?? fallback;

/** 주소에서 읽은 값을 바로잡고 빈 값을 채운다 — 모르는 값을 서버에 보내면 400이다 */
export function resolveRefundParams(params: RefundListParams): RefundListState {
  const userId = toId(params.userId);
  const view = LEGACY_TAB[params.tab] ?? params.tab;
  return {
    // 소비자 상세에서 왔으면 그 소비자의 환불을 모두 보여 준다
    tab: userId ? "ALL" : (REFUND_TABS.find((tab) => tab === view) ?? "TODO"),
    route: pick(params.route, REFUND_ROUTE_OPTIONS, ""),
    marketId: toId(params.marketId),
    period: pick(params.period, REFUND_PERIODS, "MONTH"),
    sort: pick(params.sort, REFUND_SORT_OPTIONS, "LATEST"),
    keyword: params.keyword.trim(),
    userId,
    page: params.page,
    size: params.size,
  };
}

/** 목록과 묶음별 건수에 함께 걸리는 조건 — 검색하면 나머지 조건은 서버가 무시한다 */
export function toFilterQuery(state: RefundListState): RefundFilterQuery {
  if (state.keyword) return { q: state.keyword };
  const today = todayInKst();
  if (state.userId)
    return { userId: Number(state.userId), from: REFUND_ALL_FROM };
  const days = REFUND_PERIODS.find((item) => item.value === state.period)?.days;
  return {
    route: state.route === "DELAY" ? undefined : state.route || undefined,
    delayedOnly: state.route === "DELAY" || undefined,
    marketId: state.marketId ? Number(state.marketId) : undefined,
    from: today.subtract(days ?? 30, "day").format("YYYY-MM-DD"),
    to: today.format("YYYY-MM-DD"),
  };
}

export function toListQuery(state: RefundListState): RefundListQuery {
  const { tab, keyword, sort, page, size } = state;
  return {
    ...toFilterQuery(state),
    view: keyword ? "ALL" : tab,
    // 처리할 일과 기다리는 중은 언제나 기한이 가까운 순이다
    sort: tab === "TODO" || tab === "WAITING" ? undefined : sort,
    page,
    size,
  };
}
