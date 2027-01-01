import {
  BRAND_CHECK_QUERY_KEY,
  INQUIRIES_QUERY_KEY,
  INQUIRY_DETAIL_QUERY_KEY,
  INQUIRY_TYPES_QUERY_KEY,
} from "@/features/inquiry/constants/queryKey";
import { INQUIRY_STEP } from "@/features/inquiry/constants/params";
import {
  brandCheckService,
  type BrandCheckRequest,
} from "@/features/inquiry/services/brandCheckService";
import { inquiryService } from "@/features/inquiry/services/inquiryService";
import type {
  InquiryAnswerRequest,
  InquiryListItem,
  InquiryListParams,
} from "@/features/inquiry/types/inquiry";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

/** 서버가 한 번에 내리는 최대 건수 */
const MAX_PAGE_SIZE = 100;

export type InquiryFilter = Omit<InquiryListParams, "page" | "size">;

/**
 * 왼쪽 목록. 「답변할 문의」는 기한이 빠른 순이라 모두 받아 여기서 줄 세우고,
 * 나머지는 최신순으로 20건씩 잇는다.
 */
export function useInquiryRows(filter: InquiryFilter, enabled = true) {
  const isWaiting =
    filter.status === "TO_ANSWER" || filter.status === "WAITING";

  const query = useInfiniteQuery({
    queryKey: [INQUIRIES_QUERY_KEY, filter],
    queryFn: async ({ pageParam }) => {
      if (!isWaiting) {
        return inquiryService.getInquiryList({
          ...filter,
          page: pageParam,
          size: INQUIRY_STEP,
        });
      }
      const load = (page: number) =>
        inquiryService.getInquiryList({ ...filter, page, size: MAX_PAGE_SIZE });
      const first = await load(1);
      const content = [...first.content];
      for (let page = 2; page <= first.pageInfo.totalPages; page += 1) {
        content.push(...(await load(page)).content);
      }
      return { ...first, content };
    },
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      !isWaiting && pages.length < last.pageInfo.totalPages
        ? pages.length + 1
        : undefined,
    enabled,
    placeholderData: keepPreviousData,
  });

  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const rows = useMemo(() => {
    // 이어 받는 사이 새 문의가 들어오면 같은 줄이 두 번 올 수 있다
    const unique = new Map<number, InquiryListItem>();
    data?.pages.forEach((page) =>
      page.content.forEach((item) => unique.set(item.inquiryId, item))
    );
    const list = [...unique.values()];
    if (!isWaiting) return list;
    return list.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  }, [data, isWaiting]);

  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);

  return {
    rows,
    counts: data?.pages.at(-1)?.statusCounts,
    isLoading: query.isPending || query.isPlaceholderData,
    isError: query.isError,
    refetch: query.refetch,
    hasMore: hasNextPage,
    isLoadingMore: isFetchingNextPage,
    loadMore,
  };
}

/** 탭의 「답변할 문의」 수 — 목록 응답의 건수에는 반려 이의가 섞여 있다 */
export function useToAnswerCount() {
  return useQuery({
    queryKey: [INQUIRIES_QUERY_KEY, "to-answer"],
    queryFn: inquiryService.getToAnswerCount,
  });
}

export function useInquiryDetail(inquiryId: number | null) {
  return useQuery({
    queryKey: [INQUIRY_DETAIL_QUERY_KEY, inquiryId],
    queryFn: () => inquiryService.getInquiryDetail(inquiryId as number),
    enabled: inquiryId !== null,
    retry: false,
  });
}

/** 유형 이름은 서버가 준다 — FAQ 분류와 같은 값이다 */
export function useInquiryTypes() {
  return useQuery({
    queryKey: [INQUIRY_TYPES_QUERY_KEY],
    queryFn: inquiryService.getInquiryTypes,
    staleTime: 5 * 60_000,
  });
}

/** 한 번 등록하면 고치거나 지울 수 없어 화면에서 먼저 바꾸지 않는다 */
export function useRegisterAnswer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: InquiryAnswerRequest & { inquiryId: number }) => {
      const { inquiryId, ...data } = variables;
      return inquiryService.registerAnswer(inquiryId, data);
    },
    onSuccess: (_response, { inquiryId }) => {
      void queryClient.invalidateQueries({
        queryKey: [INQUIRY_DETAIL_QUERY_KEY, inquiryId],
      });
      // 기다리지 않는다 — 목록에서 빠지면 답변 칸이 사라져 「답변을 등록했습니다.」가 안 뜬다
      void queryClient.invalidateQueries({ queryKey: [INQUIRIES_QUERY_KEY] });
    },
  });
}

export function useBrandCheck(inquiryId: number) {
  return useQuery({
    queryKey: [BRAND_CHECK_QUERY_KEY, inquiryId],
    queryFn: () => brandCheckService.get(inquiryId),
  });
}

export function useRequestBrandCheck(inquiryId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BrandCheckRequest) =>
      brandCheckService.request(inquiryId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [BRAND_CHECK_QUERY_KEY, inquiryId],
      }),
  });
}
