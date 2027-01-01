import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type {
  RefundDetail,
  RefundExecuteResponse,
  RefundItem,
  RefundAccountReason,
  RefundFilterQuery,
  RefundListQuery,
  RefundManualCompleteRequest,
  RefundSummary,
  RefundTransferCompleteRequest,
  RefundUserQuery,
  RefundVoidRequest,
} from "@/features/refund/types";

const BASE = "/admin/refunds";

/** 어드민 환불 API — 백엔드 `AdminRefundController`와 1:1 */
export const adminRefundService = {
  getList: async (params: RefundListQuery | RefundUserQuery) => {
    const { data } = await apiInstance.get<PageResponse<RefundItem>>(BASE, {
      params: paramsToSearchParams(params),
      // 화면이 실패를 본문에 그린다
      suppressErrorToast: true,
    });
    return data;
  },

  getSummary: async (params: RefundFilterQuery = {}) => {
    const { data } = await apiInstance.get<RefundSummary>(`${BASE}/summary`, {
      params: paramsToSearchParams(params),
      // 왼쪽 메뉴 숫자라 어느 화면에서든 부른다
      suppressErrorToast: true,
    });
    return data;
  },

  /** 상세 화면이 실패를 본문에 직접 그리므로 공용 에러 토스트는 끈다 */
  getDetail: async (refundTaskId: number) => {
    const { data } = await apiInstance.get<RefundDetail>(
      `${BASE}/${refundTaskId}`,
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 집행 · 재시도 공용 — 본문 없음(금액 · 경로는 서버 값) */
  execute: async (refundTaskId: number) => {
    const { data } = await apiInstance.post<RefundExecuteResponse>(
      `${BASE}/${refundTaskId}/execute`
    );
    return data;
  },

  /**
   * M3 송금 완료 기록 — 운영자가 은행에서 직접 송금한 뒤 계좌 · 완료만 남긴다(시스템은 송금하지 않는다).
   * `POST /v1/admin/refunds/{refundTaskId}/transfer-complete`.
   */
  completeTransfer: async (
    refundTaskId: number,
    body: RefundTransferCompleteRequest
  ) => {
    const { data } = await apiInstance.post<RefundItem>(
      `${BASE}/${refundTaskId}/transfer-complete`,
      body
    );
    return data;
  },

  /** 계좌 다시 요청 — 소비자가 새 계좌를 등록할 때까지 「기다리는 중」이 된다 */
  requestAccount: async (refundTaskId: number, reason: RefundAccountReason) => {
    const { data } = await apiInstance.post<RefundDetail>(
      `${BASE}/${refundTaskId}/account-request`,
      { reason }
    );
    return data;
  },

  /** 환불 거절 */
  voidRefund: async (refundTaskId: number, body: RefundVoidRequest) => {
    const { data } = await apiInstance.post<RefundItem>(
      `${BASE}/${refundTaskId}/void`,
      body
    );
    return data;
  },

  /** 환불 완료 처리 — PG에서 이미 환불한 것을 기록만 한다 */
  manualComplete: async (
    refundTaskId: number,
    body: RefundManualCompleteRequest
  ) => {
    const { data } = await apiInstance.post<RefundItem>(
      `${BASE}/${refundTaskId}/manual-complete`,
      body
    );
    return data;
  },
};
