import { recordMemoService } from "@/features/recordMemo/services/recordMemoService";
import type {
  RecordMemoPage,
  RecordMemoTarget,
} from "@/features/recordMemo/types";
import { mergeMemos } from "@/features/recordMemo/utils/mergeMemos";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";

export const RECORD_MEMO_QUERY_KEY = "admin-record-memos";

const combine = (results: Array<UseQueryResult<RecordMemoPage>>) =>
  mergeMemos(results.flatMap((result) => result.data?.content ?? []));

/** 기록 여럿의 운영자 메모를 모아 최신순으로 — 함께 남긴 글은 한 번만 */
export function useRecordMemos(
  type: RecordMemoTarget,
  targetIds: Array<number>
) {
  return useQueries({
    queries: targetIds.map((targetId) => ({
      queryKey: [RECORD_MEMO_QUERY_KEY, type, targetId],
      queryFn: () => recordMemoService.getList(type, targetId),
      retry: false,
    })),
    combine,
  });
}
