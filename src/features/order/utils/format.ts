import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";

/*
  서버 LocalDateTime은 전부 UTC 순간(`…Z`)이다 → `parseServerDateTime`. 기한은 `DueText`,
  이력 시각은 `formatEventTime`을 쓴다.
*/

/** 09.16 14:22 */
export function formatShortDateTime(value: string) {
  return parseServerDateTime(value).format("MM.DD HH:mm");
}

/** 2026.09.16 14:22 */
export function formatFullDateTime(value: string) {
  return parseServerDateTime(value).format("YYYY.MM.DD HH:mm");
}

/** 09.16 */
export function formatMonthDay(value: string) {
  return parseServerDateTime(value).format("MM.DD");
}

/** 운영자 시간대의 dayjs로(날짜 비교 · 계산용) */
export function toEventTime(value: string) {
  return parseServerDateTime(value);
}

/** 6512-0000-8823 — 12자리만 네 자리마다 끊는다. 복사와 조회에는 원래 값을 쓴다 */
export function formatInvoice(value: string) {
  return /^\d{12}$/.test(value)
    ? value.replace(/(\d{4})(?=\d)/g, "$1-")
    : value;
}

/** 58,400 */
export function formatNumber(value: number) {
  return value.toLocaleString("ko-KR");
}

/** 58,400원 */
export function formatWon(value: number) {
  return `${formatNumber(value)}원`;
}

/** 입력 중인 `2026.09.18`이 실제 날짜인지 — 형식 오류에만 에러 문구를 띄운다 */
export function parseDotDate(value: string) {
  const match = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const parsed = dayjs(`${match[1]}-${match[2]}-${match[3]}`);
  const isReal =
    parsed.isValid() && parsed.format("YYYY.MM.DD") === value.trim();
  return isReal ? parsed : null;
}

/** 이벤트 시각(배송완료 등) → 운영자 날짜 2026.09.18 */
export function toDotDate(value: string) {
  return parseServerDateTime(value).format("YYYY.MM.DD");
}

/**
 * 서버로 보내는 이벤트 시각(배송완료일 정정 · 배송완료 판정) — 서버가 `now()`(UTC)와 비교하고 그대로
 * 저장하므로, 운영자 시각을 UTC로 바꿔 시간대 없이 yyyy-MM-ddTHH:mm:ss로 보낸다(표시 쪽과 대칭).
 */
export function toLocalDateTime(value: dayjs.Dayjs) {
  return value.utc().format("YYYY-MM-DDTHH:mm:ss");
}

/** 「데일리 선크림 50ml」 */
export function itemName(item: {
  productName: string;
  optionName: string | null;
}) {
  return [item.productName, item.optionName].filter(Boolean).join(" ");
}
