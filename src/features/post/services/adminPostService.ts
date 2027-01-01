import { apiInstance } from "@/common/lib/apiInstance";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type { PageResponse } from "@/common/types/page";
import type {
  AdminPostDetail,
  AdminPostListItem,
  AdminPostListParams,
  AdminPostSummary,
  PolicyClauseItem,
  SuspendPostBody,
  SuspensionReasonItem,
} from "@/features/post/types";

const BASE = "/admin/posts";
/** 실패는 화면이 알린다 */
const QUIET = { suppressErrorToast: true };
export const adminPostService = {
  getList: async (params: AdminPostListParams) => {
    const { data } = await apiInstance.get<PageResponse<AdminPostListItem>>(
      BASE,
      { params: paramsToSearchParams(params) }
    );
    return data;
  },
  getSummary: async () => {
    const { data } = await apiInstance.get<AdminPostSummary>(`${BASE}/summary`);
    return data;
  },
  getDetail: async (postId: number): Promise<AdminPostDetail> => {
    const { data } = await apiInstance.get<AdminPostDetail>(
      `${BASE}/${postId}`,
      QUIET
    );
    return data;
  },
  getReasons: async () => {
    const { data } = await apiInstance.get<Array<SuspensionReasonItem>>(
      `${BASE}/suspension-reasons`
    );
    return data;
  },
  getClauses: async () => {
    const { data } = await apiInstance.get<Array<PolicyClauseItem>>(
      `${BASE}/policy-clauses`
    );
    return data;
  },
  /** 노출 중지 — 걸린 신고가 함께 닫힌다 */
  suspend: async (postId: number, body: SuspendPostBody) => {
    await apiInstance.post(`${BASE}/${postId}/suspend`, body, QUIET);
  },
  /** 신고 종료 — 게시물은 그대로 두고 신고를 모두 닫는다 */
  closeReports: async (postId: number) => {
    await apiInstance.post(`${BASE}/${postId}/reports/close`, {}, QUIET);
  },
  /** 다시 노출 — 이의 신청이 들어오기 전에만 */
  cancelSuspension: async (postId: number) => {
    await apiInstance.post(`${BASE}/${postId}/suspension/cancel`, {}, QUIET);
  },
  approveAppeal: async (appealId: number, comment?: string) => {
    await apiInstance.post(
      `/admin/post-appeals/${appealId}/approve`,
      { comment },
      QUIET
    );
  },
  /** 반려하면 게시물이 삭제된다 */
  rejectAppeal: async (appealId: number, comment: string) => {
    await apiInstance.post(
      `/admin/post-appeals/${appealId}/reject`,
      { comment },
      QUIET
    );
  },
};
