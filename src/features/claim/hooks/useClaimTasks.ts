import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import type {
  ClaimListItem,
  ClaimListQuery,
  ClaimTask,
} from "@/features/claim/types";
import type { PageParams, PageResponse } from "@/common/types/page";
import { useQuery } from "@tanstack/react-query";

const POLL_MS = 60_000;
const TASKS = "tasks";

/** 여러 쪽을 이어서 모두 받는다 */
async function fetchAll<T>(
  getPage: (params: PageParams) => Promise<PageResponse<T>>
) {
  const items: Array<T> = [];
  for (let page = 1; ; page += 1) {
    const data = await getPage({ page, size: 100 });
    items.push(...data.content);
    if (!data.pageInfo.hasNext) return items;
  }
}

/** 기한이 지난 신청만 — 서버 목록에 이 조건이 없어 한 단계를 모두 받아 고른다 */
export function useOverdueClaims(query: ClaimListQuery, enabled: boolean) {
  const filter = { ...query, page: 1 };
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, "overdue", filter],
    queryFn: () =>
      fetchAll<ClaimListItem>((params) =>
        adminClaimService.getList({ ...filter, ...params })
      ),
    select: (items) => items.filter((item) => item.stageOverdue),
    enabled,
    staleTime: 10_000,
  });
}

/** 처리할 일 — 기한이 가까운 순(서버 고정). 다음 할 일을 열 수 있게 모두 받는다 */
export function useClaimTasks() {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, TASKS],
    queryFn: () => fetchAll<ClaimTask>(adminClaimService.getTodos),
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}

/** 왼쪽 메뉴 숫자 — 처리할 일과 같은 계산이고, 줄은 받지 않는다 */
export function useClaimTaskCount() {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, TASKS, "count"],
    queryFn: () => adminClaimService.getTodos({ page: 1, size: 1 }),
    select: ({ content, pageInfo }) => ({
      count: pageInfo.totalResults,
      firstDueAt: content[0]?.dueAt ?? null,
    }),
    refetchInterval: POLL_MS,
    staleTime: 10_000,
  });
}
