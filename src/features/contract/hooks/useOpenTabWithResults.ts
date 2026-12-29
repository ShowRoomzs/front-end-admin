import { useEffect, useRef } from "react";

/**
 * 검색했는데 지금 목록에 결과가 없으면 결과가 있는 첫 목록을 연다.
 * 검색한 직후 한 번만 옮긴다 — 그 뒤에 0건 탭을 직접 누르면 그대로 둔다.
 */
export function useOpenTabWithResults<T extends string>(props: {
  tab: T;
  order: Array<T>;
  counts: Record<T, number | undefined>;
  /** 모든 탭의 숫자가 검색 결과로 바뀌었는가 */
  isCounted: boolean;
  onOpen: (tab: T) => void;
}) {
  const { tab, order, counts, isCounted, onOpen } = props;
  const hasSearched = useRef(false);

  useEffect(() => {
    if (!hasSearched.current || !isCounted) return;
    hasSearched.current = false;
    if (counts[tab]) return;
    const next = order.find((value) => counts[value]);
    if (next) onOpen(next);
  });

  /** 검색 버튼을 누를 때 부른다 */
  return () => {
    hasSearched.current = true;
  };
}
