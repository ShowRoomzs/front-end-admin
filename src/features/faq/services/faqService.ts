import { apiInstance } from "@/common/lib/apiInstance";
import type { PageResponse } from "@/common/types";
import {
  FAQ_CATEGORY_ALL,
  type Faq,
  type FaqCategory,
  type FaqReorderItem,
  type FaqRequest,
} from "@/features/faq/types/faq";

const PAGE_SIZE = 100;
/** 실패는 화면이 알린다 */
const QUIET = { suppressErrorToast: true };

export const faqService = {
  /** 저장할 수 있는 분류만 — 서버는 목록 거르기용 「전체」를 함께 준다 */
  getCategories: async () => {
    const { data } = await apiInstance.get<Array<FaqCategory>>(
      "/common/faqs/categories"
    );
    return data.filter((category) => category.key !== FAQ_CATEGORY_ALL);
  },
  /** 분류별로 묶어 모두 보여 주는 화면이라 끝 쪽까지 받는다 */
  getAllFaqs: async () => {
    const result: Array<Faq> = [];
    for (let page = 1; ; page += 1) {
      const { data } = await apiInstance.get<PageResponse<Faq>>("/admin/faqs", {
        params: { page, size: PAGE_SIZE },
      });
      result.push(...data.content);
      if (data.content.length === 0 || page >= data.pageInfo.totalPages) {
        return result;
      }
    }
  },
  /** 서버가 고른 분류의 맨 위에 놓는다. 새 번호는 돌려주지 않는다 */
  createFaq: async (body: FaqRequest) => {
    await apiInstance.post("/admin/faqs", body, QUIET);
  },
  updateFaq: async (faqId: number, body: FaqRequest) => {
    await apiInstance.put(`/admin/faqs/${faqId}`, body, QUIET);
  },
  deleteFaq: async (faqId: number) => {
    await apiInstance.delete(`/admin/faqs/${faqId}`, QUIET);
  },
  /** 한 분류 안의 순서(1부터) */
  reorderFaqs: async (reorderList: Array<FaqReorderItem>) => {
    await apiInstance.patch("/admin/faqs/reorder", { reorderList }, QUIET);
  },
};
