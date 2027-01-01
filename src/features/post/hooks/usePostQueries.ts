import { POST_KEYS } from "@/features/post/constants/params";
import { adminPostService } from "@/features/post/services/adminPostService";
import type { PostKind, PostMonitoringTab } from "@/features/post/types";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

const PAGE_SIZE = 20;

export function usePostSummary() {
  return useQuery({
    queryKey: POST_KEYS.SUMMARY,
    queryFn: adminPostService.getSummary,
  });
}

export function usePostDetail(postId: number | null) {
  return useQuery({
    queryKey: [...POST_KEYS.DETAIL, postId],
    queryFn: () => adminPostService.getDetail(postId as number),
    retry: false,
    enabled: postId !== null,
  });
}

/** 한 묶음의 게시물을 이어 받는다 */
export function usePostFeed(
  input: {
    kind?: PostKind;
    tab: PostMonitoringTab;
    keyword?: string;
    showroomId?: string;
  },
  isEnabled: boolean
) {
  const query = useInfiniteQuery({
    queryKey: [...POST_KEYS.LIST, input],
    queryFn: ({ pageParam }) =>
      adminPostService.getList({
        ...input,
        // 처리할 게시물은 기한 순, 처리한 게시물은 최근 처리한 순으로 서버가 늘어놓는다
        sort:
          input.tab === "TODO" || input.tab === "HANDLED"
            ? undefined
            : "LATEST",
        page: pageParam,
        size: PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.length < last.pageInfo.totalPages ? pages.length + 1 : undefined,
    enabled: isEnabled,
    placeholderData: keepPreviousData,
  });

  return {
    rows: query.data?.pages.flatMap((page) => page.content) ?? [],
    total: query.data?.pages[0]?.pageInfo.totalResults,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: () => void query.refetch(),
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (!query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

export function useSuspensionCodes(isEnabled: boolean) {
  const reasons = useQuery({
    queryKey: POST_KEYS.REASONS,
    queryFn: adminPostService.getReasons,
    enabled: isEnabled,
    staleTime: Infinity,
  });
  const clauses = useQuery({
    queryKey: POST_KEYS.CLAUSES,
    queryFn: adminPostService.getClauses,
    enabled: isEnabled,
    staleTime: Infinity,
  });
  return { reasons: reasons.data ?? [], clauses: clauses.data ?? [] };
}

/** 처리 하나 — 상태와 기한은 서버가 다시 센다. 다른 운영자가 먼저 처리했을 수 있어 실패해도 다시 받는다 */
export function usePostAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    // 기다리지 않는다 — 기다리는 사이 목록이 바뀌어 화면이 닫히면 토스트와 「다음 게시물」이 빠진다
    onSettled: () => {
      [POST_KEYS.LIST, POST_KEYS.SUMMARY, POST_KEYS.DETAIL].forEach(
        (queryKey) => void queryClient.invalidateQueries({ queryKey })
      );
    },
  });
}
