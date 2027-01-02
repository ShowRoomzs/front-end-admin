import { ORDER_QUERY_KEYS } from "@/features/order/constants/queryKeys";
import { orderService } from "@/features/order/services/orderService";
import { inquiryService } from "@/features/inquiry/services/inquiryService";
import type {
  AdminOrderDetail,
  AdminOrderListQuery,
  AdminOrderSummaryQuery,
} from "@/features/order/types";
import { searchOrders } from "@/features/order/utils/searchOrders";
import { sellerService } from "@/features/seller/services/sellerService";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

/** 상세 조건 셀렉트는 한 번에 받는 목록이다 — 서버 페이지 크기 상한(100) 안에서 받는다 */
const OPTION_PAGE_SIZE = 100;

export function useGetOrderList(query: AdminOrderListQuery, enabled = true) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.LIST, query],
    queryFn: () => orderService.getList(query),
    enabled,
    // 필터를 바꿔도 표가 깜빡이며 비지 않게 이전 결과를 들고 있는다
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** 탭 · 상태 · 이상 유형 건수 — 목록과 같은 조건으로 함께 부른다 */
export function useGetOrderSummary(query: AdminOrderSummaryQuery) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.SUMMARY, query],
    queryFn: () => orderService.getSummary(query),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** 공구별 발송 현황 */
export function useGetGroupBuyShipping() {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.SHIPPING_PROGRESS],
    queryFn: orderService.getGroupBuyShipping,
    retry: false,
  });
}

/** 공구가 끝나는(끝난) 시각 — 발송 현황 응답에는 없어 종료일이 늦은 순 공구 목록에서 찾는다 */
export function useGetGroupBuyEnds() {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.GROUP_BUY_END],
    queryFn: async () => {
      const content = await orderService.getGroupBuyOptions(
        undefined,
        "END_AT_DESC"
      );
      return new Map(
        content.map((row) => [row.groupBuyId, row.endedAt ?? row.endAt])
      );
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** 발송 기한이 지난 주문의 상품 수량(하위주문 ID → 개수) — 처리할 일 응답에는 수량이 없다 */
export function useGetLateQuantities(groupBuyId: number | null) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.LATE_QUANTITIES, groupBuyId],
    queryFn: async () => {
      const data = await orderService.getList({
        tab: "ALL",
        groupBuyId: groupBuyId ?? undefined,
        shipOverdue: true,
        page: 1,
        size: OPTION_PAGE_SIZE,
      });
      return new Map(
        data.content.flatMap((order) =>
          order.groups.map((group) => [
            group.deliveryGroupId,
            group.itemQuantity,
          ])
        )
      );
    },
    enabled: groupBuyId !== null,
    retry: false,
  });
}

/** 답변을 기다리는 문의의 답변 기한(문의 ID → 시각) — 주문 상세 응답에는 없어 그 소비자의 문의 목록에서 찾는다 */
export function useGetInquiryDues(detail: AdminOrderDetail) {
  const userId = detail.consumer.userId;
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.INQUIRY_DUES, userId],
    queryFn: async () => {
      const data = await inquiryService.getInquiryList({
        status: "WAITING",
        type: null,
        keyword: "",
        userId: String(userId),
        page: 1,
        size: OPTION_PAGE_SIZE,
      });
      return new Map(data.content.map((row) => [row.inquiryId, row.dueAt]));
    },
    enabled: detail.inquiries.some((row) => !row.answered),
    retry: false,
  });
}

/** 검색 — 기간과 조건을 쓰지 않고 전체에서 찾는다 */
export function useGetOrderSearch(keyword: string, page: number, size: number) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.LIST, "search", keyword, page, size],
    queryFn: () => searchOrders(keyword, page, size),
    enabled: keyword !== "",
    retry: false,
  });
}

export function useGetOrderDetail(orderId: number | null) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.DETAIL, orderId],
    queryFn: () => orderService.getDetail(orderId as number),
    enabled: orderId !== null,
    retry: false,
  });
}

/** 누를 때 상세를 한 번 받는다 — 서버가 조회 기록을 남기므로 미리 받지 않는다 */
export function useLoadOrderDetail() {
  const queryClient = useQueryClient();
  return (orderId: number) =>
    queryClient.fetchQuery({
      queryKey: [ORDER_QUERY_KEYS.DETAIL, orderId],
      queryFn: () => orderService.getDetail(orderId),
    });
}

/** 상세 조건 「브랜드」 — 어드민 마켓 목록(`GET /v1/admin/markets`)을 그대로 쓴다 */
export function useGetOrderBrandOptions(enabled: boolean) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.BRAND_OPTIONS],
    queryFn: async () => {
      const data = await sellerService.getSellerUserList({
        page: 1,
        size: OPTION_PAGE_SIZE,
        mainCategory: "",
        marketName: "",
      });
      return data.content.map((market) => ({
        id: String(market.marketId),
        name: market.marketName,
      }));
    },
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** 「공구」 — 브랜드를 골랐으면 그 브랜드의 것만(`GET /v1/admin/group-buys?marketId=`) */
export function useGetOrderGroupBuyOptions(marketId: string) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.GROUP_BUY_OPTIONS, marketId],
    queryFn: async () => {
      const content = await orderService.getGroupBuyOptions(
        marketId ? Number(marketId) : undefined
      );
      return content.map((groupBuy) => ({
        id: String(groupBuy.groupBuyId),
        title: groupBuy.title,
      }));
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/**
 * 상세 조건 「인플루언서」 — 시안은 브랜드에 종속시키지 않았다(종속은 공구만)라 `marketId` 없이 받는다.
 * 이름은 칩에도 쓰이므로 펼치지 않아도 인플루언서가 걸려 있으면 받는다.
 */
export function useGetOrderCreatorOptions(enabled: boolean) {
  return useQuery({
    queryKey: [ORDER_QUERY_KEYS.CREATOR_OPTIONS],
    queryFn: async () => {
      const data = await orderService.getCreatorOptions();
      return data.map((creator) => ({
        id: String(creator.creatorId),
        name: creator.showroomName ?? `#${creator.creatorId}`,
      }));
    },
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}
