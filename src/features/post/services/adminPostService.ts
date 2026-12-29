import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import {
  groupBuyPostMock,
  isGroupBuyMock,
} from "@/features/post/services/groupBuyPostMock";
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
const MAX_SIZE = 100;

export const adminPostService = {
  getList: async (params: AdminPostListParams) => {
    const { data } = await apiInstance.get<PageResponse<AdminPostListItem>>(
      BASE,
      {
        params: {
          ...params,
          keyword: params.keyword || undefined,
          showroomId: params.showroomId || undefined,
        },
      }
    );
    return data;
  },
  /** 한 상태의 게시물을 끝 쪽까지 — 처리할 게시물은 기한 순으로 다시 늘어놓아야 한다 */
  getAll: async (tab: AdminPostListParams["tab"]) => {
    const result: Array<AdminPostListItem> = [];
    for (let page = 1; ; page += 1) {
      const data = await adminPostService.getList({
        tab,
        sort: "ACTION_FIRST",
        page,
        size: MAX_SIZE,
      });
      result.push(...data.content);
      if (data.content.length === 0 || page >= data.pageInfo.totalPages) {
        return result;
      }
    }
  },
  getSummary: async () => {
    const { data } = await apiInstance.get<AdminPostSummary>(`${BASE}/summary`);
    return data;
  },
  getDetail: async (postId: number): Promise<AdminPostDetail> => {
    if (isGroupBuyMock(postId)) return groupBuyPostMock.getDetail(postId);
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
    if (isGroupBuyMock(postId)) return groupBuyPostMock.closeReports(postId);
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
