import { MemoSection } from "@/common/components/Panel/MemoSection";
import { recordMemoService } from "@/features/recordMemo/services/recordMemoService";
import type { RecordMemo, RecordMemoTarget } from "@/features/recordMemo/types";
import { mergeMemos } from "@/features/recordMemo/utils/mergeMemos";
import { useQueries, useQueryClient } from "@tanstack/react-query";

const QUERY_KEY = "admin-record-memos";

/**
 * 거래 기록의 운영자 메모. 기록이 여럿이면 쓴 글이 모두에 남는다.
 * 목록이 이미 마지막 메모를 준 화면은 `memos`로 넘겨 기록마다 다시 받지 않는다.
 */
export function RecordMemoSection(props: {
  type: RecordMemoTarget;
  targetIds: Array<number>;
  memos?: Array<RecordMemo>;
  /** 마지막 메모를 보이는 목록의 쿼리 키 */
  listKeys: ReadonlyArray<string>;
}) {
  const { type, targetIds, memos, listKeys } = props;
  const queryClient = useQueryClient();
  const loaded = useQueries({
    queries: (memos ? [] : targetIds).map((targetId) => ({
      queryKey: [QUERY_KEY, type, targetId],
      queryFn: () => recordMemoService.getList(type, targetId),
      retry: false,
    })),
    combine: (results) =>
      results.flatMap((result) => result.data?.content ?? []),
  });

  const handleCreate = async (content: string) => {
    await recordMemoService.create(type, targetIds, content);
    await Promise.all(
      [QUERY_KEY, ...listKeys].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    );
  };

  return (
    <MemoSection
      key={targetIds.join(",")}
      memos={mergeMemos(memos ?? loaded)}
      showsZero
      placeholder="통화한 사람과 내용을 적습니다. 다른 운영자가 같은 일로 또 연락하지 않도록 남깁니다."
      onCreate={handleCreate}
    />
  );
}
