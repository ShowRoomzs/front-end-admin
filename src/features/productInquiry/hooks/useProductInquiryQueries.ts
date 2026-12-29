import { useBusinessHolidays } from "@/common/hooks/useDue";
import {
  describeDueDate,
  getBusinessDueDate,
  type DueInfo,
} from "@/common/utils/dueText";
import {
  DUE_BUSINESS_DAYS,
  PRODUCT_INQUIRY_STEP,
} from "@/features/productInquiry/constants/params";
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
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

/** 서버가 한 번에 내리는 최대 건수 */
const MAX_PAGE_SIZE = 100;

export type ProductInquiryView = ProductInquiryStatusFilter | "OVERDUE";

interface Filter {
  view: ProductInquiryView;
  type: string | null;
  keyword: string;
  userId: string;
  marketId: string;
}

/** 삭제 요청의 처리 기한 · 브랜드의 답변 기한 — 둘 다 3영업일. 서버가 아직 내려 주지 않는다 */
export function useProductInquiryDue() {
  const holidays = useBusinessHolidays();
  return useCallback(
    (from: string): DueInfo =>
      describeDueDate(
        getBusinessDueDate(from, DUE_BUSINESS_DAYS, holidays),
        "business",
        holidays
      ),
    [holidays]
  );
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

/**
 * 표의 줄 — 처리할 삭제 요청(기한 빠른 순)이 맨 위, 그다음 등록일 최신순(20건씩).
 * 목록에 요청한 날이 없어(AJ-32) 처리할 요청만 상세를 함께 받아 기한을 적는다.
 */
export function useProductInquiryRows(filter: Filter) {
  const { view, ...rest } = filter;
  const describe = useProductInquiryDue();
  const hasPending = view === "ALL" || view === "DELETE_REQUESTED";
  const isWhole = view === "OVERDUE";
  const status: ProductInquiryStatusFilter = isWhole ? "WAITING" : view;

  const pendingQuery = useQuery({
    queryKey: [PRODUCT_INQUIRIES_QUERY_KEY, "pending", rest],
    queryFn: () => loadAll({ ...rest, status: "DELETE_REQUESTED" }),
    enabled: hasPending,
    placeholderData: keepPreviousData,
  });
  const listQuery = useInfiniteQuery({
    queryKey: [PRODUCT_INQUIRIES_QUERY_KEY, view, rest],
    queryFn: ({ pageParam }) =>
      isWhole
        ? loadAll({ ...rest, status })
        : productInquiryService.getProductInquiryList({
            ...rest,
            status,
            page: pageParam,
            size: PRODUCT_INQUIRY_STEP,
          }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      !isWhole && pages.length < last.pageInfo.totalPages
        ? pages.length + 1
        : undefined,
    enabled: view !== "DELETE_REQUESTED",
    placeholderData: keepPreviousData,
  });

  const pending = useMemo(
    () => (hasPending ? (pendingQuery.data?.content ?? []) : []),
    [hasPending, pendingQuery.data]
  );
  const requestedAts = useQueries({
    queries: pending.map((item) => detailOptions(item.inquiryId)),
    combine: (results) =>
      results.map((result) => result.data?.deleteRequest?.requestedAt ?? null),
  });

  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = listQuery;
  const others = useMemo(() => {
    if (view === "DELETE_REQUESTED") return [];
    const unique = new Map<number, ProductInquiryListItem>();
    data?.pages.forEach((page) =>
      page.content.forEach((item) => unique.set(item.inquiryId, item))
    );
    return [...unique.values()].filter(
      (item) =>
        item.exposureStatus !== "DELETE_REQUESTED" &&
        (!isWhole || describe(item.createdAt).tone === "over")
    );
  }, [data, describe, isWhole, view]);

  const pendingRows = pending
    .map((item, index) => ({ ...item, requestedAt: requestedAts[index] }))
    // 요청한 날을 아직 모르면 맨 뒤 — 받으면 제자리로 간다
    .sort((a, b) =>
      (a.requestedAt ?? "9999").localeCompare(b.requestedAt ?? "9999")
    );
  const rows: Array<ProductInquiryRow> = [
    ...pendingRows,
    ...others.map((item) => ({ ...item, requestedAt: null })),
  ];

  const used = [
    hasPending ? pendingQuery : null,
    view === "DELETE_REQUESTED" ? null : listQuery,
  ].filter((query) => query !== null);

  return {
    rows,
    /** 화면에 보이는 순서의 처리할 삭제 요청 */
    pendingIds: pendingRows.map((item) => item.inquiryId),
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

export interface ProductInquiryRow extends ProductInquiryListItem {
  requestedAt: string | null;
}

const detailOptions = (inquiryId: number) =>
  queryOptions({
    queryKey: [PRODUCT_INQUIRY_DETAIL_QUERY_KEY, inquiryId],
    queryFn: () => productInquiryService.getProductInquiryDetail(inquiryId),
    retry: false,
  });

export function useProductInquiryDetail(inquiryId: number | null) {
  return useQuery({
    ...detailOptions(inquiryId ?? 0),
    enabled: inquiryId !== null,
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
