/**
 * 요약에서 하나를 처리한 뒤 다음에 처리할 회원(탈퇴 대기 · 정지)을 연다 — 이 쪽에 남은 것을 먼저, 없으면 전체에서 찾는다.
 * 하나도 없으면 방금 처리한 회원을 그대로 보여 준다.
 */
export async function openNextTarget<R, T extends string>(options: {
  /** 다음 회원을 찾는 탭 */
  tab: T;
  doneId: number;
  rows: Array<R>;
  rowKey: (row: R) => number;
  isTarget: (row: R) => boolean;
  /** 그 탭의 첫 쪽 */
  fetchTab: (tab: T) => Promise<{ content: Array<R> }>;
  select: (id: number | null) => void;
  setParams: (
    patch: { tab: T; keyword: string },
    selected: number | null
  ) => void;
}) {
  const { tab, doneId, rows, rowKey, isTarget, fetchTab, select, setParams } =
    options;

  const inPage = rows.find((row) => rowKey(row) !== doneId && isTarget(row));
  if (inPage) {
    select(rowKey(inPage));
    return;
  }
  const targets = await fetchTab(tab).catch(() => null);
  const next = targets?.content.find((row) => rowKey(row) !== doneId);
  if (next) {
    setParams({ tab, keyword: "" }, rowKey(next));
  } else {
    select(doneId);
  }
}
