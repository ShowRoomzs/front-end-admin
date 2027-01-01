import {
  CHANNEL_PAGE_SIZE,
  LIST_POLL_INTERVAL,
  MESSAGE_PAGE_SIZE,
  MESSAGE_POLL_INTERVAL,
} from "@/features/thread/constants/params";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { adminThreadService } from "@/features/thread/services/adminThreadService";
import type {
  AdminChannelTab,
  AdminIssueState,
  ChannelListItem,
  MessageItem,
} from "@/features/thread/types";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

/**
 * 좌측 목록 — 정렬(「소명 미확인」 맨 위 고정 · 최근 메시지순 · 메시지 없는 채널은 맨 아래)은 서버가 확정한다.
 * 채널은 회원 수만큼 있어 페이지를 이어 붙인다(아래로 스크롤하면 다음 페이지).
 */
export function useGetChannelList(params: {
  tab: AdminChannelTab;
  state: AdminIssueState;
  keyword: string;
  enabled: boolean;
}) {
  const { tab, state, keyword, enabled } = params;
  const query = useInfiniteQuery({
    queryKey: [
      ADMIN_THREAD_QUERY_KEYS.LIST,
      tab,
      tab === "ISSUE" ? state : null,
      keyword,
    ],
    queryFn: ({ pageParam }) =>
      adminThreadService.getList({
        tab,
        state: tab === "ISSUE" ? state : undefined,
        keyword: keyword || undefined,
        page: pageParam,
        size: CHANNEL_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNext ? lastPage.pageInfo.currentPage + 1 : undefined,
    enabled,
    refetchInterval: LIST_POLL_INTERVAL,
  });

  const items = useMemo<Array<ChannelListItem>>(
    () => query.data?.pages.flatMap((page) => page.content) ?? [],
    [query.data]
  );

  return { ...query, items };
}

/** 헤더 · 정보 바 · 이슈 패널 — 스레드 진입 시 1회(설계서 3-4) */
export function useGetChannelInfo(threadId: number | null) {
  return useQuery({
    queryKey: [ADMIN_THREAD_QUERY_KEYS.INFO, threadId],
    queryFn: () => adminThreadService.getInfo(threadId as number),
    enabled: threadId !== null,
    retry: false,
  });
}

/**
 * 메시지 — 최신순 커서 페이징. 화면은 오래된 것부터 아래로 쌓이므로 뒤집어 돌려준다.
 * 폴링으로 새 메시지를 받는다(실시간 푸시 없음).
 */
export function useGetThreadMessages(threadId: number | null) {
  const query = useInfiniteQuery({
    queryKey: [ADMIN_THREAD_QUERY_KEYS.MESSAGES, threadId],
    queryFn: ({ pageParam }) =>
      adminThreadService.getMessages(threadId as number, {
        cursor: pageParam,
        size: MESSAGE_PAGE_SIZE,
      }),
    enabled: threadId !== null,
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext ? (lastPage.nextCursor ?? undefined) : undefined,
    refetchInterval: MESSAGE_POLL_INTERVAL,
    retry: false,
  });

  const messages = useMemo<Array<MessageItem>>(() => {
    const newestFirst = query.data?.pages.flatMap((page) => page.content) ?? [];
    return [...newestFirst].reverse();
  }, [query.data]);

  return {
    ...query,
    messages,
    lastReadId: query.data?.pages[0]?.counterpartLastReadMessageId ?? null,
  };
}

/** 브랜드와 인플루언서의 스레드 찾기 — 검색어가 없으면 최근에 본 스레드 */
export function usePairThreads(keyword: string) {
  const query = useInfiniteQuery({
    queryKey: [ADMIN_THREAD_QUERY_KEYS.PAIRS, keyword],
    queryFn: ({ pageParam }) =>
      adminThreadService.getPairThreads({
        keyword: keyword || undefined,
        page: pageParam,
        size: CHANNEL_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNext ? lastPage.pageInfo.currentPage + 1 : undefined,
  });
  return {
    ...query,
    items: query.data?.pages.flatMap((page) => page.content) ?? [],
    total: query.data?.pages[0]?.pageInfo.totalResults ?? 0,
  };
}

/** 스레드의 메시지를 처음까지 모두 받는다 — 이슈 기록과 금액 표가 처음부터 필요하다 */
export function useAllThreadMessages(threadId: number | null) {
  const query = useGetThreadMessages(threadId);
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError } = query;
  const { fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);
  return query;
}
