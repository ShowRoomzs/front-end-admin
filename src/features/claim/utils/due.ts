import { addBusinessDays, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type { Dayjs } from "dayjs";

/** 소비자가 이의를 낸 날 + 3영업일 안에 판정한다(결정 7-35) */
const DISPUTE_BUSINESS_DAYS = 3;
/** 회수 송장을 7일 안에 넣지 않으면 신청이 저절로 취소된다 */
const COLLECT_DAYS = 7;

/** 한국 날짜의 끝(23:59:59 KST) — 서버가 주는 기한과 같은 모양 */
const endOfKstDay = (date: Dayjs) => `${date.format("YYYY-MM-DD")}T14:59:59Z`;

/** 이의 판정 기한 — 서버가 기한을 주지 않아 여기서 센다. 공휴일을 아직 모르면 null */
export function disputeDueAt(
  disputedAt: string | null,
  holidays: ReadonlySet<string> | null
) {
  if (!disputedAt || !holidays) return null;
  const date = toKstDate(parseServerDateTime(disputedAt));
  return endOfKstDay(addBusinessDays(date, DISPUTE_BUSINESS_DAYS, holidays));
}

/** 회수 송장을 넣어야 하는 기한 */
export const collectDueAt = (requestedAt: string) =>
  endOfKstDay(
    toKstDate(parseServerDateTime(requestedAt)).add(COLLECT_DAYS, "day")
  );

/** 기한이 멈춘 날부터 기한까지 남은 날 */
export function remainingDays(dueAt: string, pausedAt: string) {
  return Math.max(
    0,
    toKstDate(parseServerDateTime(dueAt)).diff(
      toKstDate(parseServerDateTime(pausedAt)),
      "day"
    )
  );
}
