import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types/page";
import type {
  BroadcastAttachment,
  BroadcastCandidates,
  BroadcastDetail,
  BroadcastItem,
  BroadcastSendRequest,
  QuickReply,
  QuickReplyRequest,
} from "@/features/thread/broadcastTypes";
import type {
  AttachmentDownloadResponse,
  PresignRequest,
  PresignResponse,
} from "@/features/thread/types";

const BROADCASTS = "/admin/broadcasts";
const QUICK_REPLIES = "/admin/quick-replies";

/** 전체 메시지 · 자주 쓰는 답변 — 백엔드 `AdminBroadcastController`와 1:1 */
export const broadcastService = {
  getCandidates: async () => {
    const { data } = await apiInstance.get<BroadcastCandidates>(
      `${BROADCASTS}/recipients`
    );
    return data;
  },

  /** 최근에 보낸 순 */
  getList: async (params: { page: number; size: number }) => {
    const { data } = await apiInstance.get<PageResponse<BroadcastItem>>(
      BROADCASTS,
      { params }
    );
    return data;
  },

  /** 받은 사람의 이름 · 연락처가 들어 있어 열 때마다 접근 기록이 남는다 */
  getDetail: async (broadcastId: number) => {
    const { data } = await apiInstance.get<BroadcastDetail>(
      `${BROADCASTS}/${broadcastId}`,
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 201(새로 보냄) · 200(같은 clientKey — 처음 보낸 것) 모두 성공이다 */
  send: async (request: BroadcastSendRequest) => {
    const { data } = await apiInstance.post<BroadcastItem>(
      BROADCASTS,
      request,
      // 보내졌는지 모르는 실패를 화면이 따로 알린다
      { suppressErrorToast: true }
    );
    return data;
  },

  createPresignedUpload: async (request: PresignRequest) => {
    const { data } = await apiInstance.post<PresignResponse>(
      `${BROADCASTS}/attachments/presign`,
      request,
      { suppressErrorToast: true }
    );
    return data;
  },

  completeUpload: async (attachmentId: number) => {
    const { data } = await apiInstance.patch<BroadcastAttachment>(
      `${BROADCASTS}/attachments/${attachmentId}/complete`,
      undefined,
      { suppressErrorToast: true }
    );
    return data;
  },

  getDownloadUrls: async (attachmentIds: Array<number>) => {
    const { data } = await apiInstance.post<Array<AttachmentDownloadResponse>>(
      `${BROADCASTS}/attachments/download`,
      { attachmentIds }
    );
    return data;
  },

  /** 이름순 — 모든 운영자가 같은 목록을 쓴다 */
  getQuickReplies: async () => {
    const { data } = await apiInstance.get<Array<QuickReply>>(QUICK_REPLIES);
    return data;
  },

  saveQuickReply: async (id: number | null, request: QuickReplyRequest) => {
    const { data } = await (id === null
      ? apiInstance.post<QuickReply>(QUICK_REPLIES, request)
      : apiInstance.put<QuickReply>(`${QUICK_REPLIES}/${id}`, request));
    return data;
  },

  deleteQuickReply: async (id: number) => {
    await apiInstance.delete(`${QUICK_REPLIES}/${id}`);
  },
};
