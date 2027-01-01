import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type {
  ActionResponse,
  AdminGroupBuyDetail,
  AdminGroupBuyListItem,
  AdminGroupBuyListParams,
  AdminGroupBuySummary,
  AdminGroupBuyTodoItem,
  EmergencySuspensionBody,
  NoticeOptions,
  OpenRejectBody,
  PostHideBody,
  PostKeepHiddenBody,
  PostRevision,
  SuspensionNoticeBody,
  SuspensionWithdrawBody,
} from "@/features/groupBuy/types";

const BASE = "/admin/group-buys";

/** 어드민 공구 API — 백엔드 `AdminGroupBuyController`와 1:1 */
export const adminGroupBuyService = {
  getList: async (params: AdminGroupBuyListParams) => {
    const { data } = await apiInstance.get<PageResponse<AdminGroupBuyListItem>>(
      BASE,
      { params: paramsToSearchParams(params), suppressErrorToast: true }
    );
    return data;
  },

  getTodos: async (params: { keyword: string; page: number; size: number }) => {
    const { data } = await apiInstance.get<PageResponse<AdminGroupBuyTodoItem>>(
      `${BASE}/todos`,
      { params: paramsToSearchParams(params), suppressErrorToast: true }
    );
    return data;
  },

  getSummary: async () => {
    const { data } = await apiInstance.get<AdminGroupBuySummary>(
      `${BASE}/summary`,
      { suppressErrorToast: true }
    );
    return data;
  },

  getDetail: async (groupBuyId: number) => {
    const { data } = await apiInstance.get<AdminGroupBuyDetail>(
      `${BASE}/${groupBuyId}`
    );
    return data;
  },

  getNoticeOptions: async (groupBuyId: number) => {
    const { data } = await apiInstance.get<NoticeOptions>(
      `${BASE}/${groupBuyId}/admin-suspension/notice-options`
    );
    return data;
  },

  /** 게시물 판본 전체(오름차순) — 대조는 화면이 두 판을 골라 나란히 놓는다 */
  getPostRevisions: async (groupBuyId: number) => {
    const { data } = await apiInstance.get<Array<PostRevision>>(
      `${BASE}/${groupBuyId}/post/revisions`
    );
    return data;
  },

  /** 의견 첨부 — 누를 때 발급하는 짧은 수명의 다운로드 URL */
  getAppealAttachmentUrl: async (groupBuyId: number, attachmentId: number) => {
    const { data } = await apiInstance.get<{
      attachmentId: number;
      url: string;
      fileName: string;
      expiresInSeconds: number;
    }>(`${BASE}/${groupBuyId}/admin-suspension/attachments/${attachmentId}`);
    return data;
  },

  approveOpen: async (groupBuyId: number) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/open-review/approve`
    );
    return data;
  },

  rejectOpen: async (groupBuyId: number, body: OpenRejectBody) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/open-review/reject`,
      body
    );
    return data;
  },

  /** 게시물 노출 중지(M5) — 1021 기-08로 화면 명칭만 바뀌었고 서버 경로 /post/hide는 그대로다 */
  hidePost: async (groupBuyId: number, body: PostHideBody) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/post/hide`,
      body
    );
    return data;
  },

  /** 노출 중지 해제(/post/unhide) — 읽은 판본을 돌려준다. 그사이 수정됐으면 409 GROUP_BUY_POST_CHANGED_SINCE_VIEW */
  unhidePost: async (groupBuyId: number, expectedRevisionNo: number) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/post/unhide`,
      { expectedRevisionNo },
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 노출 중지 유지 — 읽은 판본을 돌려준다. 그사이 수정됐으면 409 GROUP_BUY_POST_CHANGED_SINCE_VIEW */
  keepPostHidden: async (groupBuyId: number, body: PostKeepHiddenBody) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/post/keep-hidden`,
      body,
      { suppressErrorToast: true }
    );
    return data;
  },

  noticeSuspension: async (groupBuyId: number, body: SuspensionNoticeBody) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/admin-suspension/notice`,
      body
    );
    return data;
  },

  executeSuspension: async (groupBuyId: number, executionNote: string) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/admin-suspension/execute`,
      { executionNote }
    );
    return data;
  },

  withdrawSuspension: async (
    groupBuyId: number,
    body: SuspensionWithdrawBody
  ) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/admin-suspension/withdraw`,
      body
    );
    return data;
  },

  emergencySuspend: async (
    groupBuyId: number,
    body: EmergencySuspensionBody
  ) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/admin-suspension/emergency`,
      body
    );
    return data;
  },

  approveRequest: async (
    groupBuyId: number,
    requestId: number,
    decisionReason: string
  ) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/change-requests/${requestId}/approve`,
      { decisionReason }
    );
    return data;
  },

  rejectRequest: async (
    groupBuyId: number,
    requestId: number,
    decisionReason: string
  ) => {
    const { data } = await apiInstance.post<ActionResponse>(
      `${BASE}/${groupBuyId}/change-requests/${requestId}/reject`,
      { decisionReason }
    );
    return data;
  },
};
