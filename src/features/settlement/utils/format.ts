import { parseServerDateTime } from "@/common/utils/formatDate";

/** 6,300,000원 */
export function won(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

/** 시안 차감 표기 「− 160,000원」(마이너스 기호 U+2212) */
export function minus(value: number): string {
  return `− ${won(Math.abs(value))}`;
}

/** 부호를 붙인 금액 — 0은 부호 없이 */
export function signed(value: number): string {
  if (value === 0) return won(0);
  return value < 0 ? minus(value) : `+ ${won(value)}`;
}

/*
  날짜는 모두 한국 날짜로 읽는다. 날짜만 있는 값(LocalDate)도 UTC 0시 = 한국 9시라 같은 날로 보인다.
*/
export function kst(value: string) {
  return parseServerDateTime(value).utcOffset(9);
}

/** 08.31 */
export function md(value: string | null | undefined): string {
  return value ? kst(value).format("MM.DD") : "—";
}

/** 08.31 23:59 */
export function mdhm(value: string | null | undefined): string {
  return value ? kst(value).format("MM.DD HH:mm") : "—";
}

/** 2026.08.31 */
export function ymd(value: string | null | undefined): string {
  return value ? kst(value).format("YYYY.MM.DD") : "—";
}

/** 요율 0.033 → 「3.3%」(서버 BigDecimal 요율) */
export function rate(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${Number((value * 100).toFixed(2))}%`;
}

/**
 * 계좌번호 가리기 — 「1000-1234-3390」 → 「1000-****-3390」.
 * 첫 묶음과 마지막 네 자리만 남긴다. 줄표가 없으면 앞 세 자리와 마지막 네 자리를 남긴다.
 */
export function maskAccount(number: string): string {
  const total = number.replace(/\D/g, "").length;
  const dash = number.indexOf("-");
  const head = Math.min(dash > 0 ? dash : 3, Math.max(0, total - 4));
  let seen = 0;
  return number.replace(/\d/g, (digit) => {
    seen += 1;
    return seen <= head || seen > total - 4 ? digit : "*";
  });
}
