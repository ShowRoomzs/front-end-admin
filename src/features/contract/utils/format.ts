export function formatKRW(value: number | null | undefined) {
  return value === null || value === undefined
    ? "—"
    : `${value.toLocaleString("ko-KR")}원`;
}

/** 리워드율 — 소수 둘째 자리까지, 뒤 0은 떼고 보인다(15.0 → 15% · 3.52 → 3.52%) */
export function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${Number(value.toFixed(2))}%`;
}

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const UNITS = ["", "십", "백", "천"];
const GROUPS = ["", "만", "억", "조"];

/** 계약서에 적는 한글 금액 — 1,500,000 → 「일백오십만」 */
export function koreanAmount(amount: number): string {
  if (amount === 0) return "영";
  let text = "";
  [...String(amount)].reverse().forEach((digit, index, all) => {
    if (index % 4 === 0 && all.slice(index, index + 4).some((d) => d !== "0")) {
      text = GROUPS[index / 4] + text;
    }
    if (digit !== "0") text = DIGITS[Number(digit)] + UNITS[index % 4] + text;
  });
  return text;
}
