import { apiInstance } from "@/common/lib/apiInstance";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type {
  ExceptionItem,
  ExceptionKind,
  ExceptionPage,
  ExceptionSummary,
  ExceptionTab,
} from "@/features/order/exceptionTypes";

const BASE = "/admin/order-exceptions";
/** 서버 쪽 크기 상한 */
const PAGE_SIZE = 100;

/** 백엔드 `AdminOrderExceptionController`(조회 전용) */
export const orderExceptionService = {
  getSummary: async () => {
    const { data } = await apiInstance.get<ExceptionSummary>(
      `${BASE}/summary`,
      { suppressErrorToast: true }
    );
    return data;
  },

  /** 한 유형 전부 — 오래된 순(서버 고정). 100건이 넘으면 이어서 받는다 */
  getAll: async (tab: ExceptionTab, kind: ExceptionKind) => {
    const items: Array<ExceptionItem> = [];
    for (let page = 1; ; page += 1) {
      const { data } = await apiInstance.get<ExceptionPage>(BASE, {
        params: paramsToSearchParams({ tab, kind, page, size: PAGE_SIZE }),
        suppressErrorToast: true,
      });
      items.push(...data.page.content);
      if (!data.page.pageInfo.hasNext) return items;
    }
  },
};
