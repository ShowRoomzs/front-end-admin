import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import type {
  ClaimListQuery,
  ClaimListState,
  ClaimTab,
} from "@/features/claim/types";
import { hasPeriod, toClaimQuery } from "@/features/claim/utils/params";
import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";

export function useGetClaimList(query: ClaimListQuery, enabled: boolean) {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, query],
    queryFn: () => adminClaimService.getList(query),
    enabled,
  });
}

export function useGetClaimSearch(keyword: string, page: number, size: number) {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, "search", keyword, page, size],
    queryFn: () =>
      adminClaimService.getList({
        tab: "ALL",
        q: keyword,
        sort: "REQUESTED_DESC",
        page,
        size,
      }),
    enabled: keyword !== "",
  });
}

const SERVER_TABS: Array<ClaimTab> = [
  "COLLECT_WAIT",
  "COLLECTING",
  "INSPECTION",
  "RESHIP",
  "REJECT_HOLD",
  "DONE",
  "ALL",
];

/**
 * 칸마다의 건수 — 진행 중인 칸은 신청일과 상관없이, 완료 · 전체는 고른 신청일 안에서 센다.
 * 요약은 소비자 조건을 받지 않아 소비자 상세에서 왔을 때만 목록에서 건수를 읽는다.
 */
export function useClaimCounts(state: ClaimListState) {
  const needsList = !!state.userId || state.openOnly;
  const queryOf = (tab: ClaimTab) => toClaimQuery(state, tab);
  const summaries = useQueries({
    queries: (["INSPECTION", "ALL"] as const).map((tab) => {
      const { marketId, types, reason, from } = queryOf(tab);
      const query = { marketId, types, reason, from };
      return {
        queryKey: [ADMIN_CLAIM_QUERY_KEYS.SUMMARY, query],
        queryFn: () => adminClaimService.getSummary(query),
        enabled: !needsList,
        placeholderData: keepPreviousData,
        staleTime: 10_000,
      };
    }),
  });
  const lists = useQueries({
    queries: (needsList ? SERVER_TABS : []).map((tab) => {
      const query = { ...queryOf(tab), page: 1, size: 1 };
      return {
        queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, query],
        queryFn: () => adminClaimService.getList(query),
        placeholderData: keepPreviousData,
      };
    }),
  });
  return Object.fromEntries(
    SERVER_TABS.map((tab, index) => [
      tab,
      needsList
        ? lists[index].data?.pageInfo.totalResults
        : summaries[hasPeriod(tab) ? 1 : 0].data?.tabCounts[tab],
    ])
  ) as Record<ClaimTab, number | undefined>;
}

export function useGetClaimDetail(claimId: number | null) {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.DETAIL, claimId],
    queryFn: () => adminClaimService.getDetail(claimId as number),
    enabled: claimId !== null,
    retry: false,
  });
}
