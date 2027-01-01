import { TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { formatEventTime, todayInKst, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type { RecordMemo } from "@/features/recordMemo/types";

/** 목록의 「마지막 메모」 칸 — 글은 줄이고 쓴 사람과 시각은 다 보인다 */
export function LastMemo(props: { memo: RecordMemo | null }) {
  const { memo } = props;
  if (!memo) return null;
  const time = parseServerDateTime(memo.createdAt);
  const isToday = toKstDate(time).isSame(todayInKst());
  return (
    <span className="flex gap-3" title={memo.content}>
      <span className="truncate">{memo.content}</span>
      <span className={`shrink-0 ${TEXT_QUIET}`}>
        {memo.authorName}{" "}
        {isToday ? time.format("HH:mm") : formatEventTime(memo.createdAt)}
      </span>
    </span>
  );
}
