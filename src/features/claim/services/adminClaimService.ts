import { apiInstance } from "@/common/lib/apiInstance";
import type { PageParams, PageResponse } from "@/common/types/page";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type {
  ClaimActionRequest,
  ClaimActionResponse,
  ClaimDetail,
  ClaimDisputeKeepRequest,
  ClaimListItem,
  ClaimListQuery,
  ClaimRejectRequest,
  ClaimSummary,
  ClaimSummaryQuery,
  ClaimTask,
} from "@/features/claim/types";

const BASE = "/admin/claims";

/** 어드민 반품·교환 API — 백엔드 `AdminClaimController`와 1:1 */
export const adminClaimService = {
  /** 탭 · 유형(`types` 반복) · 검색 · 정렬 · 페이지 */
  getList: async (query: ClaimListQuery) => {
    const { data } = await apiInstance.get<PageResponse<ClaimListItem>>(BASE, {
      params: paramsToSearchParams(query),
    });
    return data;
  },

  /** 칸마다의 건수 */
  getSummary: async (query: ClaimSummaryQuery) => {
    const { data } = await apiInstance.get<ClaimSummary>(`${BASE}/summary`, {
      params: paramsToSearchParams(query),
    });
    return data;
  },

  /** 처리할 일 — 기한 가까운 순 */
  getTodos: async (params: PageParams) => {
    const { data } = await apiInstance.get<PageResponse<ClaimTask>>(
      `${BASE}/todo`,
      {
        params: paramsToSearchParams(params),
        // 왼쪽 메뉴 숫자라 어느 화면에서든 부른다
        suppressErrorToast: true,
      }
    );
    return data;
  },

  getDetail: async (claimId: number) => {
    const { data } = await apiInstance.get<ClaimDetail>(`${BASE}/${claimId}`);
    return data;
  },

  /** B2 반려 이의 인용 → 운영자 사유 환불 편입. 금액은 서버 계산 */
  acceptDispute: async (claimId: number, body: ClaimActionRequest) => {
    const { data } = await apiInstance.post<ClaimActionResponse>(
      `${BASE}/${claimId}/dispute-acceptance`,
      body
    );
    return data;
  },

  /** 반려 유지(AH-25) — 사유를 소비자 문의에 답변하고 멈춘 기한을 다시 센다 */
  keepDispute: async (claimId: number, body: ClaimDisputeKeepRequest) => {
    await apiInstance.post(`${BASE}/${claimId}/dispute-rejection`, body);
  },

  /** 탈퇴한 브랜드의 검수 통과 — 반품은 바로 환불, 교환은 재발송 대기 */
  passInspection: async (claimId: number) => {
    await apiInstance.post(`${BASE}/${claimId}/inspection/pass`);
  },

  /** 탈퇴한 브랜드의 검수 반려 */
  rejectInspection: async (claimId: number, body: ClaimRejectRequest) => {
    await apiInstance.post(`${BASE}/${claimId}/inspection/reject`, body);
  },

  /** 검수 무응답 → 운영자 사유 환불 편입. 금액은 서버 계산 */
  refundUnanswered: async (claimId: number, body: ClaimActionRequest) => {
    const { data } = await apiInstance.post<ClaimActionResponse>(
      `${BASE}/${claimId}/refund-tasks`,
      body
    );
    return data;
  },
};
