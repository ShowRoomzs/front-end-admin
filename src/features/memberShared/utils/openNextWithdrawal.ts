import type { MemberListStatus } from "@/features/memberShared/types";

/**
 * 탈퇴를 승인 · 반려한 뒤 다음 탈퇴 신청을 연다 — 이 쪽에 남은 것을 먼저, 없으면 전체에서 찾는다.
 * 하나도 없으면 방금 처리한 회원을 그대로 보여 준다.
 */
export async function openNextWithdrawal<
  R extends { listStatus: MemberListStatus },
>(options: {
  doneId: number;
  rows: Array<R>;
  rowKey: (row: R) => number;
  fetchPending: () => Promise<{ content: Array<R> }>;
  select: (id: number | null) => void;
  setParams: (
    patch: { tab: "WITHDRAWAL_PENDING"; keyword: string },
    selected: number | null
  ) => void;
}) {
  const { doneId, rows, rowKey, fetchPending, select, setParams } = options;

  const inPage = rows.find(
    (row) => rowKey(row) !== doneId && row.listStatus === "WITHDRAWAL_PENDING"
  );
  if (inPage) {
    select(rowKey(inPage));
    return;
  }
  const pending = await fetchPending().catch(() => null);
  const next = pending?.content.find((row) => rowKey(row) !== doneId);
  if (next) {
    setParams({ tab: "WITHDRAWAL_PENDING", keyword: "" }, rowKey(next));
  } else {
    select(doneId);
  }
}
