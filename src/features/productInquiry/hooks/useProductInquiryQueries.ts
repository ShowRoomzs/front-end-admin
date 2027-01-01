import { PRODUCT_INQUIRY_STEP } from "@/features/productInquiry/constants/params";
import {
  PRODUCT_INQUIRIES_QUERY_KEY,
  PRODUCT_INQUIRY_DETAIL_QUERY_KEY,
  PRODUCT_INQUIRY_TYPES_QUERY_KEY,
} from "@/features/productInquiry/constants/queryKey";
import { productInquiryService } from "@/features/productInquiry/services/productInquiryService";
import type {
  ProductInquiryListItem,
  ProductInquiryListParams,
  ProductInquiryStatusFilter,
} from "@/features/productInquiry/types/productInquiry";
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

interface Filter {
  view: ProductInquiryStatusFilter;
  type: string | null;
  keyword: string;
  userId: string;
  marketId: string;
}

async function loadAll(
  params: Omit<ProductInquiryListParams, "page" | "size">
) {
  const load = (page: number) =>
    productInquiryService.getProductInquiryList({
      ...params,
      page,
      size: MAX_PAGE_SIZE,
    });
  const first = await load(1);
  const content = [...first.content];
  for (let page = 2; page <= first.pageInfo.totalPages; page += 1) {
    content.push(...(await load(page)).content);
  }
  return { ...first, content };
}

/** 표의 줄 — 처리할 삭제 요청(기한 빠른 순)이 맨 위, 그다음 등록일 최신순(20건씩) */
export function useProductInquiryRows(filter: Filter) {
  const { view, ...rest } = filter;
  const hasPending =
    view === "ALL" ||
    view === "DELETE_REQUESTED" ||
    view === "DELETE_REQUEST_ALL";

  const pendingQuery = useQuery({
    queryKey: [PRODUCT_INQUIRIES_QUERY_KEY, "pending", rest],
    queryFn: () => loadAll({ ...rest, status: "DELETE_REQUESTED" }),
    enabled: hasPending,
    placeholderData: keepPreviousData,
  });
  const listQuery = useInfiniteQuery({
    queryKey: [PRODUCT_INQUIRIES_QUERY_KEY, view, rest],
    queryFn: ({ pageParam }) =>
      productInquiryService.getProductInquiryList({
        ...rest,
        status: view,
        page: pageParam,
        size: PRODUCT_INQUIRY_STEP,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.length < last.pageInfo.totalPages ? pages.length + 1 : undefined,
    enabled: view !== "DELETE_REQUESTED",
    placeholderData: keepPreviousData,
  });

  const pending = useMemo(
    () =>
      hasPending
        ? [...(pendingQuery.data?.content ?? [])].sort((a, b) =>
            (a.dueAt ?? "").localeCompare(b.dueAt ?? "")
          )
        : [],
    [hasPending, pendingQuery.data]
  );

  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = listQuery;
  const others = useMemo(() => {
    if (view === "DELETE_REQUESTED") return [];
    const unique = new Map<number, ProductInquiryListItem>();
    data?.pages.forEach((page) =>
      page.content.forEach((item) => unique.set(item.inquiryId, item))
    );
    return [...unique.values()].filter(
      (item) => item.exposureStatus !== "DELETE_REQUESTED"
    );
  }, [data, view]);

  const used = [
    hasPending ? pendingQuery : null,
    view === "DELETE_REQUESTED" ? null : listQuery,
  ].filter((query) => query !== null);

  return {
    rows: [...pending, ...others],
    /** 화면에 보이는 순서의 처리할 삭제 요청 */
    pendingIds: pending.map((item) => item.inquiryId),
    counts: (view === "DELETE_REQUESTED"
      ? pendingQuery.data
      : data?.pages.at(-1)
    )?.statusCounts,
    isLoading: used.some((query) => query.isPending || query.isPlaceholderData),
    isError: used.some((query) => query.isError),
    refetch: () => used.forEach((query) => void query.refetch()),
    hasMore: view !== "DELETE_REQUESTED" && hasNextPage,
    isLoadingMore: isFetchingNextPage,
    loadMore: useCallback(() => void fetchNextPage(), [fetchNextPage]),
  };
}

export function useProductInquiryDetail(inquiryId: number | null) {
  return useQuery({
    queryKey: [PRODUCT_INQUIRY_DETAIL_QUERY_KEY, inquiryId],
    queryFn: () =>
      productInquiryService.getProductInquiryDetail(inquiryId as number),
    enabled: inquiryId !== null,
    retry: false,
  });
}

/** 유형은 서버가 주는 만큼 그린다 — 1:1 문의의 유형과 다른 목록이다 */
export function useProductInquiryTypes() {
  return useQuery({
    queryKey: [PRODUCT_INQUIRY_TYPES_QUERY_KEY],
    queryFn: productInquiryService.getProductInquiryTypes,
    staleTime: 5 * 60_000,
  });
}

/** 삭제 · 반려 — 되돌릴 수 없어 화면에서 먼저 바꾸지 않는다 */
export function useProductInquiryDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: {
      kind: "delete" | "reject";
      inquiryId: number;
      reason: string;
      detail?: string;
    }) => {
      const { kind, inquiryId, ...data } = variables;
      return kind === "delete"
        ? productInquiryService.executeDelete(inquiryId, data)
        : productInquiryService.rejectDeleteRequest(inquiryId, data);
    },
    onSettled: (_data, _error, { inquiryId }) => {
      void queryClient.invalidateQueries({
        queryKey: [PRODUCT_INQUIRY_DETAIL_QUERY_KEY, inquiryId],
      });
      void queryClient.invalidateQueries({
        queryKey: [PRODUCT_INQUIRIES_QUERY_KEY],
      });
    },
  });
}
