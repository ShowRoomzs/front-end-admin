import type { PageResponse } from "@/common/types/page";
import {
  GROUP_BUY_QUERY_KEYS,
  GROUP_BUY_SERVER_MAX_SIZE,
} from "@/features/groupBuy/constants/params";
import { adminGroupBuyService } from "@/features/groupBuy/services/adminGroupBuyService";
import type {
  AdminGroupBuySort,
  AdminGroupBuyTab,
} from "@/features/groupBuy/types";
import { useQueries, useQuery } from "@tanstack/react-query";

/** 한 번에 이어 받는 쪽 수 — 이보다 많으면 앞의 250건만 본다 */
const MAX_PAGES = 5;

async function fetchAll<Row>(
  load: (page: number) => Promise<PageResponse<Row>>
) {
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
  enabled: boolean
) {
  const queries = useQueries({
    queries: tabs.map((tab) => ({
      queryKey: [GROUP_BUY_QUERY_KEYS.LIST, "all", tab, sort, keyword],
      queryFn: () =>
        fetchAll((page) =>
          adminGroupBuyService.getList({
            tab,
            sort,
            keyword,
            page,
            size: GROUP_BUY_SERVER_MAX_SIZE,
          })
        ),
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

const BEFORE_TABS: Array<AdminGroupBuyTab> = ["PREPARING", "READY"];
const CLOSED_TABS: Array<AdminGroupBuyTab> = ["ENDED", "SETTLED", "SUSPENDED"];

/** 처리할 일 — 메뉴 숫자와 같은 목록. 서버가 기한이 이른 순으로 준다 */
export function useGroupBuyTasks(keyword: string, enabled = true) {
  const query = useQuery({
    queryKey: [GROUP_BUY_QUERY_KEYS.LIST, "todos", keyword],
    queryFn: () =>
      fetchAll((page) =>
        adminGroupBuyService.getTodos({
          keyword,
          page,
          size: GROUP_BUY_SERVER_MAX_SIZE,
        })
      ),
    enabled,
  });
  return {
    rows: query.data ?? [],
    isSuccess: query.isSuccess,
    isError: query.isError,
    refetch: () => void query.refetch(),
  };
}

export function useGroupBuysBeforeStart(keyword: string, enabled: boolean) {
  const list = useAllGroupBuys(BEFORE_TABS, "START_AT_ASC", keyword, enabled);
  const rows = [...list.items].sort((a, b) =>
    a.startAt.localeCompare(b.startAt)
  );
  return { ...list, rows };
}

export function useClosedGroupBuys(
  keyword: string,
  isByAmount: boolean,
  enabled: boolean
) {
  const list = useAllGroupBuys(
    CLOSED_TABS,
    isByAmount ? "SALES_DESC" : "END_AT_DESC",
    keyword,
    enabled
  );
  const rows = [...list.items].sort((a, b) =>
    isByAmount
      ? b.salesAmount - a.salesAmount
      : (b.endedAt ?? b.endAt).localeCompare(a.endedAt ?? a.endAt)
  );
  return { ...list, rows };
}
