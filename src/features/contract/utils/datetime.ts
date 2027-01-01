import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(customParseFormat);

const SERVER_FORMAT = "YYYY-MM-DDTHH:mm:ss";

/** 날짜 칸 · 시각 칸에 적힌 글자 그대로 — 「2026.08.14」 「10:05」 */
export interface DateTimeText {
  date: string;
  time: string;
}

export const EMPTY_DATE_TIME: DateTimeText = { date: "", time: "" };

export function toDateTimeText(serverValue: string | null): DateTimeText {
  if (!serverValue) return EMPTY_DATE_TIME;
  const at = parseServerDateTime(serverValue);
  return { date: at.format("YYYY.MM.DD"), time: at.format("HH:mm") };
}

export const nowText = (): DateTimeText => ({
  date: dayjs().format("YYYY.MM.DD"),
  time: dayjs().format("HH:mm"),
});

/** 「2026.8.4」 「20260804」 → 「2026.08.04」. 날짜가 아니면 그대로 둔다 */
export function normalizeDate(raw: string): string {
  const parts = /^(\d{4})\D?(\d{1,2})\D?(\d{1,2})$/.exec(raw.trim());
  if (!parts) return raw;
  return `${parts[1]}.${parts[2].padStart(2, "0")}.${parts[3].padStart(2, "0")}`;
}

/** 「905」 「9:05」 → 「09:05」. 시각이 아니면 그대로 둔다 */
export function normalizeTime(raw: string): string {
  const parts = /^(\d{1,2}):?(\d{2})$/.exec(raw.trim());
  return parts ? `${parts[1].padStart(2, "0")}:${parts[2]}` : raw;
}

/**
 * 칸에 적힌 글자 → 서버로 보낼 값(UTC · 시간대 표기 없음). 날짜나 시각이 틀리면 null.
 */
export function toServerDateTime(text: DateTimeText): string | null {
  const local = dayjs(
    `${normalizeDate(text.date)} ${normalizeTime(text.time)}`,
    "YYYY.MM.DD HH:mm",
    true
  );
  return local.isValid() ? local.utc().format(SERVER_FORMAT) : null;
}

/** 서버 시각을 `toServerDateTime`과 같은 형식으로 — 문자열로 앞뒤를 견준다 */
export function toServerComparable(value: string | null) {
  return value ? parseServerDateTime(value).utc().format(SERVER_FORMAT) : null;
}

export const nowForServer = () => dayjs.utc().format(SERVER_FORMAT);

export function sameMinute(a: string | null, b: string | null) {
  if (!a || !b) return a === b;
  return parseServerDateTime(a).isSame(parseServerDateTime(b), "minute");
}

/** 「08.18 10:00」 — 없으면 「–」 */
export function monthDayTime(value: string | null) {
  return value ? parseServerDateTime(value).format("MM.DD HH:mm") : "–";
}

/** 「2026.08.18 10:00」 — 없으면 「–」 */
export function yearDateTime(value: string | null) {
  return value ? parseServerDateTime(value).format("YYYY.MM.DD HH:mm") : "–";
}

/** 「08.22 ~ 09.05」 */
export function monthDayRange(startAt: string | null, endAt: string | null) {
  if (!startAt || !endAt) return "–";
  const format = (value: string) => parseServerDateTime(value).format("MM.DD");
  return `${format(startAt)} ~ ${format(endAt)}`;
}

/** 계약서에 적는 날짜 「2026년 08월 14일 10:05」 — 없으면 「–」 */
export function longDate(value: string | null, hasTime = true) {
  if (!value) return "–";
  return parseServerDateTime(value).format(
    hasTime ? "YYYY년 MM월 DD일 HH:mm" : "YYYY년 MM월 DD일"
  );
}
