import { ADMIN_CLAIM_QUERY_KEYS } from "@/features/claim/constants/queryKeys";
import { adminClaimService } from "@/features/claim/services/adminClaimService";
import type {
  ClaimListQuery,
  ClaimListState,
  ClaimTab,
} from "@/features/claim/types";
import { hasPeriod, toClaimQuery } from "@/features/claim/utils/params";
import { searchClaims } from "@/features/claim/utils/searchClaims";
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
    queryFn: () => searchClaims(keyword, page, size),
    enabled: keyword !== "",
  });
}

/** 단계별 건수 · 이의 건수(왼쪽 메뉴 숫자) */
export function useGetClaimSummary() {
  return useQuery({
    queryKey: [ADMIN_CLAIM_QUERY_KEYS.SUMMARY],
    queryFn: adminClaimService.getSummary,
    staleTime: 10_000,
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

/** 칸마다의 건수 — 요약은 조건을 받지 않아, 조건이나 신청일이 걸린 칸은 목록에서 건수만 읽는다 */
export function useClaimCounts(state: ClaimListState) {
  const { data: summary } = useGetClaimSummary();
  const hasFilter =
    !!(state.type || state.reason || state.marketId || state.userId) ||
    state.openOnly;
  const listed = SERVER_TABS.filter((tab) => hasFilter || hasPeriod(tab));
  const results = useQueries({
    queries: listed.map((tab) => {
      const query = { ...toClaimQuery(state, tab), page: 1, size: 1 };
      return {
        queryKey: [ADMIN_CLAIM_QUERY_KEYS.LIST, query],
        queryFn: () => adminClaimService.getList(query),
        placeholderData: keepPreviousData,
      };
    }),
  });
  return Object.fromEntries(
    SERVER_TABS.map((tab) => {
      const index = listed.indexOf(tab);
      return [
        tab,
        index >= 0
          ? results[index].data?.pageInfo.totalResults
          : summary?.tabCounts[tab],
      ];
    })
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
