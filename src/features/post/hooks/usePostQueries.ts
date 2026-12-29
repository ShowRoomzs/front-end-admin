import { useBusinessHolidays } from "@/common/hooks/useDue";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import {
  describeDueDate,
  getBusinessDueDate,
  toKstDate,
  type DueInfo,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import {
  POST_KEYS,
  REVIEW_BUSINESS_DAYS,
} from "@/features/post/constants/params";
import { adminPostService } from "@/features/post/services/adminPostService";
import { groupBuyPostMock } from "@/features/post/services/groupBuyPostMock";
import type {
  AdminPostListItem,
  PostMonitoringTab,
} from "@/features/post/types";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";

const PAGE_SIZE = 20;

export function usePostSummary() {
  return useQuery({
    queryKey: POST_KEYS.SUMMARY,
    queryFn: adminPostService.getSummary,
  });
}

const detailQuery = (postId: number) => ({
  queryKey: [...POST_KEYS.DETAIL, postId],
  queryFn: () => adminPostService.getDetail(postId),
  retry: false,
});

export function usePostDetail(postId: number | null) {
  return useQuery({ ...detailQuery(postId ?? 0), enabled: postId !== null });
}

/** 공구 게시물 — 개발 서버 목업(AJ-38) */
function useGroupBuyPosts(isEnabled: boolean) {
  const { data } = useQuery({
    queryKey: [...POST_KEYS.LIST, "GROUP_BUY"],
    queryFn: groupBuyPostMock.getList,
    enabled: DEV_MOCK_ENABLED && isEnabled,
  });
  return data;
}

export interface TaskRow extends AdminPostListItem {
  due: DueInfo | null;
}

/**
 * 「신고 · 이의 신청」 — 처리할 게시물(기한 순)과 처리한 게시물(최근 순).
 * 목록에 신고 기한이 없어 첫 신고 때를 상세에서 받아 3영업일을 센다(AJ-15).
 * 신고 종료 · 다시 노출한 게시물은 목록에서 가려낼 값이 없어 빠져 있다(AJ-39 ④).
 */
export function usePostTasks(isEnabled: boolean) {
  const useTab = (tab: PostMonitoringTab) =>
    useQuery({
      queryKey: [...POST_KEYS.LIST, "TASK", tab],
      queryFn: () => adminPostService.getAll(tab),
      enabled: isEnabled,
    });
  const reported = useTab("REPORTED");
  const underReview = useTab("UNDER_REVIEW");
  const suspended = useTab("SUSPENDED");
  const closed = useTab("CLOSED");
  const groupBuyPosts = useGroupBuyPosts(isEnabled);
  const holidays = useBusinessHolidays();

  const reportedRows = useMemo(
    () => [
      ...(reported.data ?? []),
      ...(groupBuyPosts ?? []).filter(
        (post) => post.monitoringStatus === "REPORTED"
      ),
    ],
    [reported.data, groupBuyPosts]
  );
  const firstReportedAt = useQueries({
    queries: reportedRows.map((row) => ({
      ...detailQuery(row.postId),
      staleTime: 60_000,
    })),
    combine: (results) =>
      results.map((result) => result.data?.reports?.firstPendingAt ?? null),
  });

  const tasks = useMemo<Array<TaskRow>>(() => {
    const rows = [
      ...reportedRows.map((row, index) => {
        const at = firstReportedAt[index];
        return {
          row,
          dueDate: at
            ? getBusinessDueDate(at, REVIEW_BUSINESS_DAYS, holidays)
            : null,
        };
      }),
      ...(underReview.data ?? []).map((row) => ({
        row,
        dueDate: row.reviewDueAt
          ? toKstDate(parseServerDateTime(row.reviewDueAt))
          : null,
      })),
    ];
    return rows
      .sort(
        (a, b) =>
          (a.dueDate?.valueOf() ?? Infinity) -
            (b.dueDate?.valueOf() ?? Infinity) || a.row.postId - b.row.postId
      )
      .map(({ row, dueDate }) => ({
        ...row,
        due: dueDate ? describeDueDate(dueDate, "business", holidays) : null,
      }));
  }, [reportedRows, firstReportedAt, underReview.data, holidays]);

  const done = useMemo(
    () => [
      ...(groupBuyPosts ?? []).filter(
        (post) => post.monitoringStatus === "SUSPENDED"
      ),
      // 서버가 이의 신청 기한 순으로 준다 — 기한이 늦을수록 최근에 중지했다
      ...[...(suspended.data ?? [])].reverse(),
      ...[...(closed.data ?? [])].sort((a, b) =>
        (b.deletedAt ?? "").localeCompare(a.deletedAt ?? "")
      ),
    ],
    [groupBuyPosts, suspended.data, closed.data]
  );

  const queries = [reported, underReview, suspended, closed];
  return {
    tasks,
    done,
    isLoading: queries.some((query) => query.isPending),
    isError: queries.some((query) => query.isError),
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
}

/** 「전체」 — 최신순으로 이어 받는다 */
export function usePostFeed(
  input: {
    kind: string;
    tab: PostMonitoringTab;
    keyword: string;
    showroomId: string;
  },
  isEnabled: boolean
) {
  const { kind, tab, keyword, showroomId } = input;
  const isGeneral = kind !== "GROUP_BUY";
  const query = useInfiniteQuery({
    queryKey: [...POST_KEYS.LIST, "FEED", tab, keyword, showroomId],
    queryFn: ({ pageParam }) =>
      adminPostService.getList({
        tab,
        sort: "LATEST",
        keyword,
        showroomId,
        page: pageParam,
        size: PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.length < last.pageInfo.totalPages ? pages.length + 1 : undefined,
    enabled: isEnabled && isGeneral,
    placeholderData: keepPreviousData,
  });
  const groupBuyPosts = useGroupBuyPosts(isEnabled && kind === "GROUP_BUY");

  const rows = useMemo(() => {
    if (isGeneral) return query.data?.pages.flatMap((page) => page.content);
    return groupBuyPosts?.filter(
      (post) =>
        (tab === "ALL" || post.monitoringStatus === tab) &&
        `${post.showroomName} ${post.groupBuy?.title}`.includes(keyword)
    );
  }, [isGeneral, query.data, groupBuyPosts, tab, keyword]);

  return {
    rows: rows ?? [],
    isLoading: isGeneral ? query.isPending : !groupBuyPosts,
    isError: isGeneral && query.isError,
    refetch: () => void query.refetch(),
    hasMore: isGeneral && query.hasNextPage,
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
