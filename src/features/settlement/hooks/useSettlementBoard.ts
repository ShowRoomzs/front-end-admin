import { useBusinessHolidays } from "@/common/hooks/useDue";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  SettlementDetail,
  SettlementListParams,
  SettlementListResponse,
} from "@/features/settlement/types";
import {
  buildTodos,
  type SettlementBoard,
  type SettlementTodo,
} from "@/features/settlement/utils/board";
import {
  keepPreviousData,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";

const SERVER_PAGE_SIZE = 100;
const MAX_PAGES = 10;
const BOARD_KEY = [SETTLEMENT_QUERY_KEYS.LIST, "BOARD"];

const BASE_PARAMS: SettlementListParams = {
  tab: "ALL",
  keyword: "",
  sort: "",
  marketId: "",
  creatorId: "",
  page: 1,
  size: SERVER_PAGE_SIZE,
};

/** 100건씩 이어 받는다(최대 1,000건) */
async function fetchAll<T>(
  fetchPage: (
    params: SettlementListParams
  ) => Promise<SettlementListResponse<T>>,
  params: Partial<SettlementListParams> = {}
) {
  const content: Array<T> = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= MAX_PAGES) {
    const data = await fetchPage({ ...BASE_PARAMS, ...params, page });
    content.push(...data.content);
    hasNext = data.pageInfo.hasNext;
    page += 1;
  }
  return { content, isTruncated: hasNext };
}

/** 처리할 일 · 묶음 · 합계를 주는 조회가 서버에 없어 탭마다 차례로 받아 화면에서 모은다 */
async function fetchBoard(): Promise<SettlementBoard> {
  const all = await fetchAll(adminSettlementService.getSettlementList, {
    sort: "SCHEDULE_DESC",
  });
  // 지급 실패는 오래돼도 빠지면 안 되므로 따로 받아 합친다
  const failed = await adminSettlementService.getSettlementList({
    ...BASE_PARAMS,
    tab: "PAYOUT_FAILED",
  });
  const evidence = await fetchAll(adminSettlementService.getEvidenceList);
  const clawbacks = await fetchAll(adminSettlementService.getClawbackList);
  const overdue = await fetchAll(
    adminSettlementService.getCashReceiptOverdueList
  );
  const known = new Set(all.content.map((row) => row.settlementId));
  return {
    settlements: [
      ...all.content,
      ...failed.content.filter((row) => !known.has(row.settlementId)),
    ],
    evidence: evidence.content,
    clawbacks: clawbacks.content,
    overdueReceipts: overdue.content,
    undeliveredAmount: failed.toolbar?.undeliveredAmount ?? 0,
    isTruncated: all.isTruncated,
  };
}

export function useSettlementBoard() {
  return useQuery({
    queryKey: BOARD_KEY,
    queryFn: fetchBoard,
    staleTime: 10_000,
  });
}

/**
 * 처리한 뒤 열 다음 일 — 처리 전에 보던 순서에서 바로 아래, 맨 아래였으면 맨 위. 남은 일이 없으면 `null`.
 * 목록을 거치지 않고 들어왔으면 남은 일의 첫 줄을 연다.
 */
export function useNextTodo() {
  const holidays = useBusinessHolidays();
  const queryClient = useQueryClient();
  return useCallback(
    async (doneKey: string): Promise<SettlementTodo | null> => {
      const before = queryClient.getQueryData<SettlementBoard>(BOARD_KEY);
      const fresh = await queryClient.fetchQuery({
        queryKey: BOARD_KEY,
        queryFn: fetchBoard,
        staleTime: 0,
      });
      const rest = buildTodos(fresh, holidays).filter(
        (todo) => todo.key !== doneKey
      );
      if (!before) return rest[0] ?? null;
      const order = buildTodos(before, holidays).map((todo) => todo.key);
      const index = order.indexOf(doneKey);
      const following = [...order.slice(index + 1), ...order];
      const nextKey = following.find((key) =>
        rest.some((todo) => todo.key === key)
      );
      return rest.find((todo) => todo.key === nextKey) ?? rest[0] ?? null;
    },
    [queryClient, holidays]
  );
}

/** 보이는 줄의 상세(금액 · 다시 보낸 횟수) — 한 번에 하나씩 읽는다 */
let detailQueue: Promise<unknown> = Promise.resolve();

function fetchDetailInTurn(settlementId: number, signal: AbortSignal) {
  const run = detailQueue.then(() => {
    // 기다리는 사이 화면을 떠났으면 보내지 않는다
    signal.throwIfAborted();
    return adminSettlementService.getDetail(settlementId);
  });
  detailQueue = run.catch(() => undefined);
  return run;
}

export function useTodoDetails(settlementIds: Array<number>) {
  return useQueries({
    queries: [...new Set(settlementIds)].map((settlementId) => ({
      queryKey: [SETTLEMENT_QUERY_KEYS.DETAIL, settlementId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchDetailInTurn(settlementId, signal),
      staleTime: 60_000,
      retry: false,
    })),
    combine: combineDetails,
  });
}

function combineDetails(
  results: Array<{ data: SettlementDetail | undefined }>
) {
  return new Map(
    results.flatMap(({ data }) =>
      data ? [[data.settlementId, data] as const] : []
    )
  );
}

export interface SettlementSearch {
  keyword: string;
  marketId: string;
  creatorId: string;
}

/** 전체 기간 검색 — 정산 목록과 차감(차감번호 · 환불한 주문번호)을 함께 찾는다 */
export function useSettlementSearch(search: SettlementSearch) {
  const { keyword, marketId, creatorId } = search;
  return useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.LIST, "SEARCH", search],
    queryFn: async () => {
      const found = await fetchAll(adminSettlementService.getSettlementList, {
        sort: "SCHEDULE_DESC",
        keyword,
        marketId,
        creatorId,
      });
      if (!keyword) return { settlements: found.content, clawbacks: [] };
      const clawbacks = await fetchAll(adminSettlementService.getClawbackList, {
        keyword,
      });
      return { settlements: found.content, clawbacks: clawbacks.content };
    },
    enabled: Boolean(keyword || marketId || creatorId),
    placeholderData: keepPreviousData,
  });
}
