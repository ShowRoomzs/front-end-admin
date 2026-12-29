export function formatKRW(value: number | null | undefined) {
  return value === null || value === undefined
    ? "—"
    : `${value.toLocaleString("ko-KR")}원`;
}

/** 리워드율 — 소수점 뒤 0은 떼고 보인다(15.0 → 15%) */
export function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${Number(value.toFixed(1))}%`;
}
