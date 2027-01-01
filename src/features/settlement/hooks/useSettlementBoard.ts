import type { PageResponse } from "@/common/types/page";
import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  SettlementListParams,
  SettlementListResponse,
  SettlementTodo,
} from "@/features/settlement/types";
import {
  todoKey,
  type SettlementBoard,
} from "@/features/settlement/utils/board";
import {
  keepPreviousData,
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
async function fetchPages<T>(
  fetchPage: (page: number) => Promise<PageResponse<T>>
) {
  const content: Array<T> = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= MAX_PAGES) {
    const data = await fetchPage(page);
    content.push(...data.content);
    hasNext = data.pageInfo.hasNext;
    page += 1;
  }
  return { content, isTruncated: hasNext };
}

function fetchAll<T>(
  fetchPage: (
    params: SettlementListParams
  ) => Promise<SettlementListResponse<T>>,
  params: Partial<SettlementListParams> = {}
) {
  return fetchPages((page) => fetchPage({ ...BASE_PARAMS, ...params, page }));
}

/** 지급할 정산 · 지급 내역의 묶음과 합계는 화면에서 모은다 */
async function fetchBoard(): Promise<SettlementBoard> {
  const todos = await fetchPages((page) =>
    adminSettlementService.getTodos({ page, size: SERVER_PAGE_SIZE })
  );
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
    todos: todos.content,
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
  const queryClient = useQueryClient();
  return useCallback(
    async (doneKey: string): Promise<SettlementTodo | null> => {
      const before = queryClient.getQueryData<SettlementBoard>(BOARD_KEY);
      const fresh = await queryClient.fetchQuery({
        queryKey: BOARD_KEY,
        queryFn: fetchBoard,
        staleTime: 0,
      });
      const rest = fresh.todos.filter((todo) => todoKey(todo) !== doneKey);
      if (!before) return rest[0] ?? null;
      const order = before.todos.map(todoKey);
      const index = order.indexOf(doneKey);
      const following = [...order.slice(index + 1), ...order];
      const nextKey = following.find((key) =>
        rest.some((todo) => todoKey(todo) === key)
      );
      return rest.find((todo) => todoKey(todo) === nextKey) ?? rest[0] ?? null;
    },
    [queryClient]
  );
}

export interface SettlementSearch {
  keyword: string;
  marketId: string;
  creatorId: string;
}

/** 전체 기간 검색. 회원 상세에서 넘어오면 그 회원의 정산 */
export function useSettlementSearch(search: SettlementSearch) {
  const { keyword, marketId, creatorId } = search;
  return useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.LIST, "SEARCH", search],
    queryFn: async () => {
      const { content } = keyword
        ? await fetchPages((page) =>
            adminSettlementService.search({
              q: keyword,
              page,
              size: SERVER_PAGE_SIZE,
            })
          )
        : await fetchAll(adminSettlementService.getSettlementList, {
            sort: "SCHEDULE_DESC",
            marketId,
            creatorId,
          });
      return content;
    },
    enabled: Boolean(keyword || marketId || creatorId),
    placeholderData: keepPreviousData,
  });
}
