/** 서버가 세율을 주지 않을 때 쓰는 원천징수 세율 — 2027-01-01 지급분부터 · 지방소득세 포함(AI-30) */
const WITHHOLDING_RATE = "2.2%";

/** 서버 글(「원천징수 2.2%」)에 적힌 세율. 없으면 지금 세율 */
export const withholdingRateOf = (label: string | null | undefined): string =>
  label?.match(/\d+(\.\d+)?%/)?.[0] ?? WITHHOLDING_RATE;
