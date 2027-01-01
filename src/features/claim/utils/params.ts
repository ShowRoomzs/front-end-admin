import { todayInKst } from "@/common/utils/dueText";
import {
  CLAIM_DUE_SORT,
  CLAIM_DUE_TABS,
  CLAIM_MAX_DAYS,
  CLAIM_OVERDUE_LABEL,
  CLAIM_PERIODS,
  CLAIM_REASON_OPTIONS,
  CLAIM_SORT_OPTIONS,
  CLAIM_TABS,
  CLAIM_TYPE_OPTIONS,
} from "@/features/claim/constants/params";
import type {
  ClaimListParams,
  ClaimListQuery,
  ClaimListState,
  ClaimListTab,
  ClaimTab,
} from "@/features/claim/types";

const toId = (value: string) => (/^[1-9]\d*$/.test(value) ? value : "");
const pick = <T extends string>(
  value: string,
  options: Array<{ value: T }>,
  fallback: T
) => options.find((option) => option.value === value)?.value ?? fallback;

/** 신청일로 좁히는 칸 — 진행 중인 단계는 신청일과 상관없이 모두 보인다 */
export const hasPeriod = (tab: string) => tab === "DONE" || tab === "ALL";

/** 기한이 있는 칸은 기한 가까운 순이 기본 */
export const claimSortOptions = (tab: ClaimListTab) =>
  CLAIM_DUE_TABS.includes(tab)
    ? [CLAIM_DUE_SORT, ...CLAIM_SORT_OPTIONS]
    : CLAIM_SORT_OPTIONS;

/** 주소에서 읽은 값을 바로잡고 빈 값을 채운다 — 모르는 값을 서버에 보내면 400이다 */
export function resolveClaimParams(params: ClaimListParams): ClaimListState {
  const marketId = toId(params.marketId);
  const userId = toId(params.userId);
  const tab =
    CLAIM_TABS.find((item) => item === params.tab) ??
    // 다른 화면에서 조건을 달고 왔으면 그 조건의 신청을 모두 보여 준다
    (marketId || userId ? "ALL" : "TASK");
  return {
    tab,
    type: pick(params.type, CLAIM_TYPE_OPTIONS, ""),
    reason: pick(params.reason, CLAIM_REASON_OPTIONS, ""),
    marketId,
    period: pick(params.period, CLAIM_PERIODS, userId ? "YEAR" : "MONTH"),
    sort: pick(
      params.sort,
      claimSortOptions(tab),
      claimSortOptions(tab)[0].value
    ),
    keyword: params.keyword.trim(),
    userId,
    openOnly: params.openOnly === "true",
    overdue: params.overdue === "true" && tab in CLAIM_OVERDUE_LABEL,
    page: params.page,
    size: params.size,
  };
}

export const claimFrom = (days = CLAIM_MAX_DAYS) =>
  todayInKst().subtract(days, "day").format("YYYY-MM-DD");

/** 화면 조건 → `GET /v1/admin/claims` */
export function toClaimQuery(
  state: ClaimListState,
  tab: ClaimTab
): ClaimListQuery {
  const days = CLAIM_PERIODS.find((item) => item.value === state.period)?.days;
  return {
    tab,
    types: state.type ? [state.type] : undefined,
    reason: state.reason || undefined,
    from: claimFrom(hasPeriod(tab) ? days : undefined),
    sort: state.sort,
    marketId: state.marketId ? Number(state.marketId) : undefined,
    userId: state.userId ? Number(state.userId) : undefined,
    openOnly: state.openOnly || undefined,
    page: state.page,
    size: state.size,
  };
}
