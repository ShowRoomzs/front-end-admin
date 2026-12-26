import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

const PAGE_SIZE = 100;

/** 메모는 바로 위에 있어 쓰고 고친 기록을 이력에서 뺀다(지운 기록은 남긴다). 서버가 빼기 전까지 화면이 거른다(AF-37) */
const HIDDEN_TYPES = ["MEMO_CREATED", "MEMO_UPDATED"];

interface HistoryPage<T> {
  total: number;
  content: Array<T>;
}

/**
 * 처리 이력 — 메모 기록을 뺀 건수를 맞게 세려고 한 번에 100건을 받는다.
 * `preview`는 상세 응답의 최신 몇 건으로, 전체를 받기 전에 먼저 보인다.
 */
export function useMemberHistories<T>(options: {
  queryKey: Array<unknown>;
  fetchPage: (page: number, size: number) => Promise<HistoryPage<T>>;
  typeOf: (item: T) => string;
  preview: Array<T> | undefined;
}) {
  const { queryKey, fetchPage, typeOf, preview } = options;
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.content.length, 0);
      return last.content.length > 0 && loaded < last.total
        ? pages.length + 1
        : undefined;
    },
    enabled: preview !== undefined,
  });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  const { items, total } = useMemo(() => {
    const all = data?.pages.flatMap((page) => page.content) ?? preview ?? [];
    const shown = all.filter((item) => !HIDDEN_TYPES.includes(typeOf(item)));
    const serverTotal = data?.pages[0]?.total ?? all.length;
    return {
      items: shown,
      total: hasNextPage
        ? serverTotal - (all.length - shown.length)
        : shown.length,
    };
    // typeOf는 필드 하나를 읽는 함수라 바뀌어도 결과가 같다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, preview, hasNextPage]);

  const onLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return { items, total, onLoadMore };
}
