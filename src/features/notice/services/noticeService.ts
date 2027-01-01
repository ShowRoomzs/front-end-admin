import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types";
import type {
  NoticeDetail,
  NoticeFormRequest,
  NoticeListItem,
} from "@/features/notice/types/notice";

const BASE_PATH = "/admin/notices";
const PAGE_SIZE = 100;
/** 실패는 화면이 알린다 */
const QUIET = { suppressErrorToast: true };

export const noticeService = {
  /** 묶음별로 모두 보여 주는 화면이라 끝 쪽까지 받는다 */
  getAllNotices: async (keyword?: string) => {
    const result: Array<NoticeListItem> = [];
    for (let page = 1; ; page += 1) {
      const { data } = await apiInstance.get<PageResponse<NoticeListItem>>(
        BASE_PATH,
        { params: { page, size: PAGE_SIZE, keyword } }
      );
      result.push(...data.content);
      if (data.content.length === 0 || page >= data.pageInfo.totalPages) {
        return result;
      }
    }
  },
  getNotice: async (noticeId: number) => {
    const { data } = await apiInstance.get<NoticeDetail>(
      `${BASE_PATH}/${noticeId}`,
      QUIET
    );
    return data;
  },
  createNotice: async (body: NoticeFormRequest) => {
    await apiInstance.post(BASE_PATH, body, QUIET);
  },
  updateNotice: async (noticeId: number, body: NoticeFormRequest) => {
    await apiInstance.put(`${BASE_PATH}/${noticeId}`, body, QUIET);
  },
  endNotice: async (noticeId: number) => {
    await apiInstance.patch(`${BASE_PATH}/${noticeId}/end`, undefined, QUIET);
  },
  /** 등록일이 그대로라 예전 자리로 돌아간다 */
  publishNotice: async (noticeId: number) => {
    await apiInstance.patch(
      `${BASE_PATH}/${noticeId}/publish`,
      undefined,
      QUIET
    );
  },
};
