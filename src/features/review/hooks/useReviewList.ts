import { queryClient } from "@/common/lib/queryClient";
import type {
  ReviewCounts,
  ReviewListPage,
  ReviewTab,
} from "@/features/review/types";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

/*
  서버 목록은 신청 시각순뿐이라(정렬을 고르는 값이 없다) 심사 순서는 화면에서 맞춘다.
  - 대기: 모두 받아 기한이 가까운 순(= 먼저 신청한 순). 처리하면 이어서 열 다음 신청도 이 순서로 고른다.
  - 승인 · 반려: 한 번에 100건씩 이어 받고 받은 묶음 안에서 처리일 최신순. 100건까지는 전체 순서와 같다.
  - 전체: 대기를 먼저 놓고 그 아래에 처리한 신청을 잇는다.
*/
const PAGE_SIZE = 100;

interface UseReviewListParams<T> {
  /** 목록 쿼리 키 — 처리 뒤 이 키로 무효화하면 사이드바 숫자까지 같이 새로 읽는다 */
  listKey: string;
  tab: ReviewTab;
  keyword: string;
  /** 05의 브랜드 · 인플루언서 거르기처럼 목록을 더 좁히는 값 */
  scope?: string;
  fetchPage: (params: {
    tab: ReviewTab;
    keyword: string;
    page: number;
    size: number;
  }) => Promise<ReviewListPage<T>>;
  getId: (item: T) => number;
  isPending: (item: T) => boolean;
  getSubmittedAt: (item: T) => string;
  getProcessedAt: (item: T) => string | null;
}

export interface ReviewList<T> {
  items: Array<T>;
  /** 대기 신청만 — 처리한 뒤 다음 신청을 고르는 데 쓴다 */
  pendingItems: Array<T>;
  counts: ReviewCounts | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  /** 처리한 신청을 서버 응답을 기다리지 않고 대기에서 뺀다 */
  removePending: (id: number) => Promise<void>;
}

const EMPTY: Array<never> = [];

export function useReviewList<T>(
  params: UseReviewListParams<T>
): ReviewList<T> {
  const {
    listKey,
    tab,
    keyword,
    scope = "",
    fetchPage,
    getId,
    isPending,
    getSubmittedAt,
    getProcessedAt,
  } = params;

  const pendingQuery = useQuery({
    queryKey: [listKey, "review-pending", scope, keyword],
    queryFn: async () => {
      const first = await fetchPage({
        tab: "PENDING",
        keyword,
        page: 1,
        size: PAGE_SIZE,
      });
      const items = [...first.content];
      let hasNext = first.pageInfo.hasNext;
      for (let page = 2; hasNext; page += 1) {
        const next = await fetchPage({
          tab: "PENDING",
          keyword,
          page,
          size: PAGE_SIZE,
        });
        items.push(...next.content);
        hasNext = next.pageInfo.hasNext;
      }
      items.sort((a, b) => getSubmittedAt(a).localeCompare(getSubmittedAt(b)));
      return { items, counts: first.statusCounts };
    },
  });

  const doneQuery = useInfiniteQuery({
    queryKey: [listKey, "review-done", scope, keyword, tab],
    queryFn: ({ pageParam }) =>
      fetchPage({ tab, keyword, page: pageParam, size: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last, _pages, page) =>
      last.pageInfo.hasNext ? page + 1 : undefined,
    enabled: tab !== "PENDING",
  });

  const pendingItems = pendingQuery.data?.items ?? EMPTY;

  const doneItems = useMemo(
    () =>
      (doneQuery.data?.pages ?? []).flatMap((page) =>
        page.content
          .filter((item) => !isPending(item))
          .sort((a, b) =>
            (getProcessedAt(b) ?? getSubmittedAt(b)).localeCompare(
              getProcessedAt(a) ?? getSubmittedAt(a)
            )
          )
      ),
    [doneQuery.data, getProcessedAt, getSubmittedAt, isPending]
  );

  const items = useMemo(() => {
    if (tab === "PENDING") {
      return pendingItems;
    }
    return tab === "ALL" ? [...pendingItems, ...doneItems] : doneItems;
  }, [doneItems, pendingItems, tab]);

  const removePending = useCallback(
    async (id: number) => {
      const key = [listKey, "review-pending"];
      // 처리 직전에 나간 조회가 늦게 도착해 방금 처리한 신청을 되살리지 않게 멈춘다
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueriesData<{ items: Array<T>; counts: ReviewCounts }>(
        { queryKey: key },
        (data) =>
          data && {
            ...data,
            items: data.items.filter((item) => getId(item) !== id),
          }
      );
    },
    [getId, listKey]
  );

  const needsPending = tab === "PENDING" || tab === "ALL";
  const needsDone = tab !== "PENDING";

  return {
    items,
    pendingItems,
    counts: pendingQuery.data?.counts,
    isLoading:
      (needsPending && pendingQuery.isPending) ||
      (needsDone && doneQuery.isPending),
    isError:
      (needsPending && pendingQuery.isError) ||
      (needsDone && doneQuery.isError),
    refetch: () => {
      void pendingQuery.refetch();
      if (needsDone) {
        void doneQuery.refetch();
      }
    },
    hasMore: needsDone && doneQuery.hasNextPage,
    isLoadingMore: doneQuery.isFetchingNextPage,
    loadMore: () => {
      void doneQuery.fetchNextPage();
    },
    removePending,
  };
}
