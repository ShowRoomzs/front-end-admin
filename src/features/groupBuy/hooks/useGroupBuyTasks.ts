import { useBusinessHolidays } from "@/common/hooks/useDue";
import type { TaskDue } from "@/features/contract/utils/view";
import {
  GROUP_BUY_QUERY_KEYS,
  GROUP_BUY_SERVER_MAX_SIZE,
} from "@/features/groupBuy/constants/params";
import { adminGroupBuyService } from "@/features/groupBuy/services/adminGroupBuyService";
import type {
  AdminGroupBuyDetail,
  AdminGroupBuyListItem,
  AdminGroupBuySort,
  AdminGroupBuyTab,
} from "@/features/groupBuy/types";
import { taskDue } from "@/features/groupBuy/utils/view";
import { useQueries } from "@tanstack/react-query";

/** 한 탭에서 이어 받는 쪽 수 — 이보다 많으면 앞의 250건만 본다 */
const MAX_PAGES = 5;
const DETAIL_STALE_MS = 60_000;

async function fetchAll(
  tab: AdminGroupBuyTab,
  sort: AdminGroupBuySort,
  keyword: string
) {
  const load = (page: number) =>
    adminGroupBuyService.getList({
      tab,
      sort,
      keyword,
      page,
      size: GROUP_BUY_SERVER_MAX_SIZE,
    });
  const first = await load(1);
  const lastPage = Math.min(first.pageInfo.totalPages, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => load(i + 2))
  );
  return [first, ...rest].flatMap((page) => page.content);
}

/** 서버의 여러 탭을 모두 받아 하나로 합친다(순서는 받는 쪽에서 정한다) */
function useAllGroupBuys(
  tabs: Array<AdminGroupBuyTab>,
  sort: AdminGroupBuySort,
  keyword: string,
  enabled = true
) {
  const queries = useQueries({
    queries: tabs.map((tab) => ({
      queryKey: [GROUP_BUY_QUERY_KEYS.LIST, "all", tab, sort, keyword],
      queryFn: () => fetchAll(tab, sort, keyword),
      enabled,
    })),
  });
  return {
    items: queries.flatMap((query) => query.data ?? []),
    isSuccess: queries.every((query) => query.isSuccess),
    isError: queries.some((query) => query.isError),
    refetch: () => queries.forEach((query) => query.refetch()),
  };
}

function toDetailMap(
  results: Array<{ data?: AdminGroupBuyDetail; isError: boolean }>
) {
  return {
    map: new Map(
      results.flatMap(({ data }) =>
        data ? [[data.groupBuy.groupBuyId, data] as const] : []
      )
    ),
    isSettled: results.every(({ data, isError }) => !!data || isError),
  };
}

/** 할 일 종류 · 기한 · 판매 값은 목록에 없어 필요한 줄만 상세를 받아 채운다(AG-27) */
export function useGroupBuyDetails(ids: Array<number>) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: [GROUP_BUY_QUERY_KEYS.DETAIL, id],
      queryFn: () => adminGroupBuyService.getDetail(id),
      staleTime: DETAIL_STALE_MS,
    })),
    combine: toDetailMap,
  });
}

export interface GroupBuyTaskRow {
  item: AdminGroupBuyListItem;
  detail: AdminGroupBuyDetail | undefined;
  due: TaskDue | null;
}

const TASK_TABS: Array<AdminGroupBuyTab> = ["ACTION_REQUIRED"];
const BEFORE_TABS: Array<AdminGroupBuyTab> = ["PREPARING", "READY"];
const CLOSED_TABS: Array<AdminGroupBuyTab> = ["ENDED", "SETTLED", "SUSPENDED"];

/** 처리할 일 — 메뉴 숫자와 같은 목록을 기한이 가까운 순으로 */
export function useGroupBuyTasks(keyword: string) {
  const holidays = useBusinessHolidays();
  const list = useAllGroupBuys(TASK_TABS, "ACTION_REQUIRED_FIRST", keyword);
  const details = useGroupBuyDetails(list.items.map((item) => item.groupBuyId));

  const rows: Array<GroupBuyTaskRow> = list.items.map((item) => {
    const detail = details.map.get(item.groupBuyId);
    return { item, detail, due: detail ? taskDue(detail, holidays) : null };
  });
  rows.sort(
    (a, b) =>
      (a.due?.date.valueOf() ?? Infinity) - (b.due?.date.valueOf() ?? Infinity)
  );
  return {
    ...list,
    rows,
    // 기한이 상세에만 있어 모두 받기 전에는 순서를 정할 수 없다
    isSuccess: list.isSuccess && details.isSettled,
  };
}

export function useGroupBuysBeforeStart(keyword: string, enabled: boolean) {
  const list = useAllGroupBuys(BEFORE_TABS, "CREATED_DESC", keyword, enabled);
  const rows = [...list.items].sort((a, b) =>
    a.startAt.localeCompare(b.startAt)
  );
  return { ...list, rows };
}

export function useClosedGroupBuys(keyword: string, enabled: boolean) {
  const list = useAllGroupBuys(CLOSED_TABS, "CREATED_DESC", keyword, enabled);
  const rows = [...list.items].sort((a, b) => b.endAt.localeCompare(a.endAt));
  return { ...list, rows };
}
