import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

/*
  기한 글자는 세 가지뿐이다(AJ-64 ⑧ · DS 7장) — 「09.23까지」 · 「오늘까지」 · 「2일 지남」.
  영업일로 정한 기한은 「2영업일 지남」. 요일과 남은 날은 적지 않는다.
  오늘이나 다음 영업일까지면 노랑, 지나면 빨강. 화면에서는 `DueText` · `useFormatDue`를 쓴다.
*/

const KST_OFFSET_MINUTES = 9 * 60;
const DATE_KEY = "YYYY-MM-DD";
const NO_HOLIDAYS: ReadonlySet<string> = new Set();

export type DueTone = "normal" | "near" | "over";
/** 기한을 세는 단위 — 영업일로 정한 기한이면 `business` */
export type DueUnit = "day" | "business";

export interface DueInfo {
  /** 「09.23까지」 · 「오늘까지」 · 「2일 지남」 */
  text: string;
  tone: DueTone;
  /** 「09.23」 — 상세의 기한 칸에서 「09.21까지 · 2일 지남」을 적을 때 */
  date: string;
}

/** 시각 → 한국 날짜 0시(날짜끼리만 비교하도록 UTC로 고정) */
export function toKstDate(moment: Dayjs): Dayjs {
  return dayjs.utc(moment.utcOffset(KST_OFFSET_MINUTES).format(DATE_KEY));
}

export function todayInKst(): Dayjs {
  return toKstDate(dayjs());
}

function isBusinessDay(date: Dayjs, holidays: ReadonlySet<string>) {
  const day = date.day();
  return day !== 0 && day !== 6 && !holidays.has(date.format(DATE_KEY));
}

/** `from` 다음 날부터 영업일만 센다 — 서버 `BusinessCalendar.addBusinessDays`와 같다 */
export function addBusinessDays(
  from: Dayjs,
  days: number,
  holidays: ReadonlySet<string>
): Dayjs {
  let date = from;
  let left = days;
  while (left > 0) {
    date = date.add(1, "day");
    if (isBusinessDay(date, holidays)) left -= 1;
  }
  return date;
}

/**
 * 접수 시각 + N영업일의 한국 날짜 — 서버가 기한을 내려 주지 않는 화면에서 쓴다.
 * 공휴일을 아직 모르면(`null`) 주말만 뺀다.
 */
export function getBusinessDueDate(
  receivedAt: string,
  days: number,
  holidays: ReadonlySet<string> | null
): Dayjs {
  return addBusinessDays(
    toKstDate(parseServerDateTime(receivedAt)),
    days,
    holidays ?? NO_HOLIDAYS
  );
}

/** `from` 다음 날부터 `to`까지의 영업일 수 */
function countBusinessDays(
  from: Dayjs,
  to: Dayjs,
  holidays: ReadonlySet<string>
) {
  let count = 0;
  for (
    let date = from.add(1, "day");
    !date.isAfter(to);
    date = date.add(1, "day")
  ) {
    if (isBusinessDay(date, holidays)) count += 1;
  }
  return count;
}

/** 한국 날짜 기한 → 글자와 색. 공휴일을 아직 모르면(`null`) 영업일 수는 적지 않는다 */
export function describeDueDate(
  due: Dayjs,
  unit: DueUnit,
  holidays: ReadonlySet<string> | null
): DueInfo {
  const today = todayInKst();
  const date = due.format("MM.DD");
  const known = holidays ?? NO_HOLIDAYS;
  const overDays = today.diff(due, "day");

  if (overDays > 0) {
    if (unit === "day") {
      return { text: `${overDays}일 지남`, tone: "over", date };
    }
    const count = holidays ? countBusinessDays(due, today, holidays) : 0;
    // 기한 다음이 주말뿐이면 지난 영업일은 아직 0이다
    return {
      text: count > 0 ? `${count}영업일 지남` : "기한 지남",
      tone: "over",
      date,
    };
  }
  if (overDays === 0) return { text: "오늘까지", tone: "near", date };
  const isNear = !due.isAfter(addBusinessDays(today, 1, known));
  return { text: `${date}까지`, tone: isNear ? "near" : "normal", date };
}

/** 서버가 준 기한 시각 → 글자와 색 */
export function describeDue(
  dueAt: string,
  unit: DueUnit,
  holidays: ReadonlySet<string> | null
): DueInfo {
  return describeDueDate(toKstDate(parseServerDateTime(dueAt)), unit, holidays);
}

/** 이력 · 메모 시각 — 올해면 「08.05 14:20」, 지난해부터는 연도를 붙인다 */
export function formatEventTime(at: string | null): string {
  if (!at) return "";
  const time = parseServerDateTime(at);
  return time.format(
    time.isSame(dayjs(), "year") ? "MM.DD HH:mm" : "YYYY.MM.DD HH:mm"
  );
}
