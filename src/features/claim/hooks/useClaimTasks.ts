import { useBusinessHolidays } from "@/common/hooks/useDue";
import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { useGetClaimSummary } from "@/features/claim/hooks/useAdminClaimQueries";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import type {
  ClaimListItem,
  ClaimListQuery,
  ClaimTab,
} from "@/features/claim/types";
import { disputeDueAt } from "@/features/claim/utils/due";
import { claimFrom } from "@/features/claim/utils/params";
import { useInspectTasks } from "@/features/order/hooks/useOrderTasks";
import { useQuery } from "@tanstack/react-query";

export interface ClaimTask {
  claimId: number;
  kind: "DISPUTE" | "INSPECTION";
  item: ClaimListItem;
  dueAt: string | null;
}

/** 한 단계 전부 — 100건이 넘으면 이어서 받는다 */
async function fetchStage(tab: ClaimTab, filter?: ClaimListQuery) {
  const items: Array<ClaimListItem> = [];
  for (let page = 1; ; page += 1) {
    const data = await adminClaimService.getList({
      ...filter,
      tab,
      from: claimFrom(),
      sort: "ELAPSED_ASC",
      page,
      size: 100,
    });
    items.push(...data.content);
    if (!data.pageInfo.hasNext) return items;
  }
}

/** 늦어진 신청만 — 서버 목록에 이 조건이 없어 한 단계를 모두 받아 고른다 */
export function useOverdueClaims(query: ClaimListQuery, enabled: boolean) {
  const filter = { ...query, page: 1 };
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, "stage", filter],
    queryFn: () => fetchStage(filter.tab, filter),
    enabled,
    staleTime: 10_000,
  });
}

/**
 * 처리할 일 — 소비자 이의 판정과 검수 무응답 환불. 기한이 가까운 순.
 * 반품은 기한이 지나면 자동 승인되므로 검수 무응답은 사실상 교환이다. 자동 승인이 계속 실패해
 * 알림 3회를 넘긴 반품은 서버가 운영자 환불을 열어 주므로 거르지 않는다.
 * 건수는 왼쪽 메뉴 숫자(`useClaimTaskCount`)와 같다.
 */
export function useClaimTasks() {
  const summary = useGetClaimSummary();
  const inspects = useInspectTasks();
  const holidays = useBusinessHolidays();
  const disputeCount = summary.data?.disputeCount ?? 0;
  const inspectCount = inspects.data?.length ?? 0;
  const isReady = summary.isSuccess && !inspects.isPending;

  const rows = useQuery({
    queryKey: [
      ADMIN_CLAIM_QUERY_KEYS.LIST,
      "tasks",
      disputeCount > 0,
      inspectCount > 0,
    ],
    queryFn: async () => {
      const [held, inspected] = await Promise.all([
        disputeCount > 0 ? fetchStage("REJECT_HOLD") : [],
        inspectCount > 0 ? fetchStage("INSPECTION") : [],
      ]);
      return { held, inspected };
    },
    enabled: isReady && disputeCount + inspectCount > 0,
    staleTime: 10_000,
  });

  const disputes = (rows.data?.held ?? [])
    .filter((item) => item.disputeOpen)
    .map((item): ClaimTask => ({
      claimId: item.claim.claimId,
      kind: "DISPUTE",
      item,
      dueAt: disputeDueAt(item.disputedAt, holidays),
    }));
  const overdue = (rows.data?.inspected ?? []).flatMap(
    (item): Array<ClaimTask> => {
      const task = inspects.data?.find(
        (row) => row.claimId === item.claim.claimId
      );
      return task
        ? [
            {
              claimId: item.claim.claimId,
              kind: "INSPECTION",
              item,
              dueAt: task.dueAt,
            },
          ]
        : [];
    }
  );

  return {
    tasks: [...disputes, ...overdue].sort((a, b) =>
      (a.dueAt ?? "").localeCompare(b.dueAt ?? "")
    ),
    isPending:
      summary.isPending ||
      inspects.isPending ||
      (rows.isPending && rows.isFetching),
    isError: summary.isError || inspects.isError || rows.isError,
    refetch: () =>
      Promise.all([summary.refetch(), inspects.refetch(), rows.refetch()]),
  };
}

/** 왼쪽 메뉴 숫자 — 목록을 받지 않고 센다 */
export function useClaimTaskCount() {
  const { data: summary } = useGetClaimSummary();
  const { data: inspects } = useInspectTasks();
  // 한쪽만 세면 실제보다 적게 보인다
  return summary && inspects && summary.disputeCount + inspects.length;
}
