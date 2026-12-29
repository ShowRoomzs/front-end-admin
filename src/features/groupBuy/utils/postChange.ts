import type { PostRevision } from "@/features/groupBuy/types";
import { diffSentences, type DiffKind } from "@/features/groupBuy/utils/diff";

export interface PostPart {
  text: string;
  kind: DiffKind;
  /** 지워진 문장이면 그 문장이 처음 없어진 판의 시각 */
  removedAt?: string;
}

/** 이 문장이 `base` 뒤 어느 수정에서 없어졌는가 */
function removedAt(text: string, base: PostRevision, later: PostRevision[]) {
  const sentence = text.trim();
  return later.find(
    (revision) =>
      revision.revisionNo > base.revisionNo &&
      !(revision.content ?? "").includes(sentence)
  )?.createdAt;
}

/**
 * 기준 판(중단 예고 · 노출 중지 때의 본문)에서 지금 본문까지 바뀐 문장을 한 줄기로 잇는다.
 * 지운 문장이 먼저, 새 문장이 뒤. 바뀐 것이 없으면 null.
 */
export function postChange(
  revisions: Array<PostRevision>,
  basis: "noticeBasis" | "hiddenBasis"
): Array<PostPart> | null {
  const base = revisions.find((revision) => revision[basis]);
  const latest = revisions.find((revision) => revision.latest);
  if (!base || !latest || base.revisionNo === latest.revisionNo) return null;
  const { before, after, changed } = diffSentences(
    base.content ?? "",
    latest.content ?? ""
  );
  if (!changed) return null;

  const parts: Array<PostPart> = [];
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (before[i] && before[i].kind === "removed") {
      const { text, kind } = before[i];
      parts.push({ text, kind, removedAt: removedAt(text, base, revisions) });
      i += 1;
    } else if (after[j] && after[j].kind === "added") {
      parts.push(after[j]);
      j += 1;
    } else {
      // 두 판에 모두 있는 문장 — 띄어쓰기는 지금 본문을 따른다
      parts.push(after[j]);
      i += 1;
      j += 1;
    }
  }
  return parts;
}
