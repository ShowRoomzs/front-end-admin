import { apiInstance } from "@/common/lib/apiInstance";
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams";
import type {
  RecordMemoPage,
  RecordMemoTarget,
} from "@/features/recordMemo/types";

const BASE = "/admin/record-memos";
/** 한 번에 보낼 수 있는 대상 수 */
const MAX_TARGETS = 100;

/** 거래 기록의 운영자 메모 — 주문 · 반품·교환 · 환불 · 정산이 함께 쓴다 */
export const recordMemoService = {
  getList: async (type: RecordMemoTarget, targetId: number) => {
    const { data } = await apiInstance.get<RecordMemoPage>(
      `${BASE}/${type}/${targetId}`,
      { params: paramsToSearchParams({ page: 1, size: 100 }) }
    );
    return data;
  },

  /** 고른 기록 모두에 같은 글을 남긴다 */
  create: async (
    type: RecordMemoTarget,
    targetIds: Array<number>,
    content: string
  ) => {
    for (let i = 0; i < targetIds.length; i += MAX_TARGETS) {
      await apiInstance.post(`${BASE}/${type}`, {
        targetIds: targetIds.slice(i, i + MAX_TARGETS),
        content,
      });
    }
  },
};
