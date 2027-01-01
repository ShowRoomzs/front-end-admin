import { TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import type { RecordMemo } from "@/features/recordMemo/types";

/** 목록의 「마지막 메모」 칸 — 글은 줄이고 쓴 사람과 시각은 다 보인다 */
export function LastMemo(props: { memo: RecordMemo | null }) {
  const { memo } = props;
  if (!memo) return null;
  return (
    <span className="flex gap-3" title={memo.content}>
      <span className="truncate">{memo.content}</span>
      <span className={`shrink-0 ${TEXT_QUIET}`}>
        {memo.authorName} {formatEventTime(memo.createdAt)}
      </span>
    </span>
  );
}
