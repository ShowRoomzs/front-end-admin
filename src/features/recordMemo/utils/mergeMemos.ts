import type { RecordMemo } from "@/features/recordMemo/types";

/** 여러 기록에 함께 남긴 글은 한 번만 적는다 — 최신순 */
export function mergeMemos(memos: Array<RecordMemo>) {
  const unique = new Map(
    memos.map((memo) => [
      [memo.authorName, memo.createdAt, memo.content].join("|"),
      memo,
    ])
  );
  return [...unique.values()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}
