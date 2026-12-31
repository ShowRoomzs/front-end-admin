import { apiInstance } from "@/common/lib/apiInstance";
import { getApiError } from "@/common/utils/apiError";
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
/** 없는 것을 확인했으면 한동안 다시 묻지 않는다. 서버를 되돌릴 수 있어 끝까지 믿지는 않는다 */
const REMOVED_TTL_MS = 10 * 60_000;
let removedAt = -Infinity;

/**
 * 백엔드 `AdminOrderExceptionController`(조회 전용).
 * 다음 배포에서 없어진다(백엔드 68 · AH-18) — 그 서버에서는 `orderDelayService`가 대신한다.
 */
export const orderExceptionService = {
  /** API가 없는 서버(404)면 null. 500 · 네트워크 오류는 그대로 던진다 */
  getSummary: async () => {
    if (Date.now() - removedAt < REMOVED_TTL_MS) return null;
    try {
      const { data } = await apiInstance.get<ExceptionSummary>(
        `${BASE}/summary`,
        { suppressErrorToast: true }
      );
      return data;
    } catch (error) {
      if (getApiError(error).status !== 404) throw error;
      removedAt = Date.now();
      return null;
    }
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
