import { apiInstance } from "@/common/lib/apiInstance";
import type { PageParams, PageResponse } from "@/common/types/page";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type { UserPrivacyAccessReason } from "@/features/consumer/types/consumerDetail";
import type { AdminGroupBuyListItem } from "@/features/groupBuy/types";
import type {
  AdminOrderCreatorOption,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOrderListQuery,
  AdminOrderSummary,
  AdminOrderSummaryQuery,
  CancelCommand,
  CancelRequestApproveCommand,
  CorrectDeliveredAtRequest,
  DefectClaimRequest,
  DefectClaimResponse,
  GroupBuyShipping,
  OperatorRefundRequest,
  OrderTodo,
  OrderTodoQuery,
  ShipmentRequest,
} from "@/features/order/types";

const BASE = "/admin/orders";
const groupPath = (deliveryGroupId: number, action: string) =>
  `${BASE}/groups/${deliveryGroupId}/${action}`;

/**
 * 어드민 주문 API — 백엔드 `AdminOrderController`와 1:1.
 * 조치는 전부 하위주문(`deliveryGroupId`) 단위이고, 성공하면 갱신된 주문 상세를 돌려준다(B6만 생성 id).
 */
export const orderService = {
  getList: async (query: AdminOrderListQuery) => {
    const { data } = await apiInstance.get<PageResponse<AdminOrderListItem>>(
      BASE,
      { params: paramsToSearchParams(query) }
    );
    return data;
  },

  /** 탭 · 상태 · 이상 유형 건수 — 목록과 같은 조건(탭 · 상태 · 이상 유형 · 정렬 제외) */
  getSummary: async (query: AdminOrderSummaryQuery) => {
    const { data } = await apiInstance.get<AdminOrderSummary>(
      `${BASE}/summary`,
      { params: paramsToSearchParams(query) }
    );
    return data;
  },

  /** 처리할 일 — 기한 가까운 순(서버 고정) */
  getTodos: async (query: OrderTodoQuery & PageParams) => {
    const { data } = await apiInstance.get<PageResponse<OrderTodo>>(
      `${BASE}/todo`,
      { params: paramsToSearchParams(query) }
    );
    return data;
  },

  /** 공구별 발송 현황 — 아직 보낼 주문이 남은 공구 전부 */
  getGroupBuyShipping: async () => {
    const { data } = await apiInstance.get<Array<GroupBuyShipping>>(
      `${BASE}/group-buy-shipping`
    );
    return data;
  },

  /** 받는 사람 정보를 10분 동안 연다 — 누가 왜 봤는지 처리 이력에 남는다 */
  unmask: async (orderId: number, reason: UserPrivacyAccessReason) => {
    const { data } = await apiInstance.post<AdminOrderDetail>(
      `${BASE}/${orderId}/privacy-unmask`,
      { reason }
    );
    return data;
  },

  lock: async (orderId: number) => {
    await apiInstance.post<void>(`${BASE}/${orderId}/privacy-lock`);
  },

  getDetail: async (orderId: number) => {
    const { data } = await apiInstance.get<AdminOrderDetail>(
      `${BASE}/${orderId}`
    );
    return data;
  },

  /**
   * 상세 조건 「공구」 — 공구 전체(탭 없이 = 전 상태), 브랜드를 골랐으면 그 브랜드의 것만. 셀렉트는 한 번에 받는
   * 목록이다. 서버(`AdminGroupBuyController` · `PagingRequest`)에는 페이지 크기 상한이 없어
   * 최근 100건으로 끊는다 — 더 오래된 공구는 브랜드를 먼저 고르면 나온다.
   */
  getGroupBuyOptions: async (
    marketId?: number,
    sort: "CREATED_DESC" | "END_AT_DESC" = "CREATED_DESC"
  ) => {
    const { data } = await apiInstance.get<PageResponse<AdminGroupBuyListItem>>(
      "/admin/group-buys",
      {
        params: paramsToSearchParams({
          marketId,
          sort,
          page: 1,
          size: 100,
        }),
      }
    );
    return data.content;
  },

  /** 상세 조건 「인플루언서」 — 공구를 1건 이상 연 인플루언서만(쇼룸명순 · 페이지 없음) */
  getCreatorOptions: async () => {
    const { data } = await apiInstance.get<Array<AdminOrderCreatorOption>>(
      "/admin/group-buys/creators"
    );
    return data;
  },

  /** B3 배송완료일 정정 */
  correctDeliveredAt: async (
    deliveryGroupId: number,
    body: CorrectDeliveredAtRequest
  ) => {
    const { data } = await apiInstance.patch<AdminOrderDetail>(
      groupPath(deliveryGroupId, "delivered-at"),
      body
    );
    return data;
  },

  /** B4 운영자 대행 송장 등록 — 송장 형식 · 중복은 폼이 직접 그려서 토스트를 끈다 */
  registerShipment: async (deliveryGroupId: number, body: ShipmentRequest) => {
    const { data } = await apiInstance.post<AdminOrderDetail>(
      groupPath(deliveryGroupId, "shipment"),
      body,
      { suppressErrorToast: true }
    );
    return data;
  },

  /** B4 · B5 운영자 대행 직권 취소(미발송분) */
  cancel: async (deliveryGroupId: number, body: CancelCommand) => {
    const { data } = await apiInstance.post<AdminOrderDetail>(
      groupPath(deliveryGroupId, "cancel"),
      body
    );
    return data;
  },

  /** 취소 요청 승인(브랜드 무응답) — PG가 바로 환불한다 */
  approveCancelRequest: async (
    cancelRequestId: number,
    body: CancelRequestApproveCommand
  ) => {
    const { data } = await apiInstance.post<AdminOrderDetail>(
      `${BASE}/cancel-requests/${cancelRequestId}/approve`,
      body
    );
    return data;
  },

  /** B5 운영자 사유 환불 편입 — 집행은 환불 관리 */
  enqueueRefund: async (
    deliveryGroupId: number,
    body: OperatorRefundRequest
  ) => {
    const { data } = await apiInstance.post<AdminOrderDetail>(
      groupPath(deliveryGroupId, "refund-tasks"),
      body
    );
    return data;
  },

  /** B6 구매확정 후 하자 · 반품 대신 열기 */
  openDefectClaim: async (
    deliveryGroupId: number,
    body: DefectClaimRequest
  ) => {
    const { data } = await apiInstance.post<DefectClaimResponse>(
      groupPath(deliveryGroupId, "defect-claims"),
      body
    );
    return data;
  },
};
