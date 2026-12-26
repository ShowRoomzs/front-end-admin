import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

/*
  처리 기한 = 신청일(한국 날짜) + 3영업일 23:59.

  서버가 아직 기한을 주지 않아(요청서 AF-3) 화면에서 센다. 세는 방법은 서버 `BusinessCalendar.addBusinessDays`와 같다 —
  신청한 날은 빼고, 토 · 일과 공휴일(`/common/business-holidays`)을 건너뛴다.
  서버가 기한을 내려주면 `getReviewDeadline`에 그 날짜를 넘기고 `addBusinessDays`는 지운다.
*/

const REVIEW_BUSINESS_DAYS = 3;
const KST_OFFSET_MINUTES = 9 * 60;
const DATE_KEY = "YYYY-MM-DD";
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export type ReviewDeadlineTone = "normal" | "near" | "over";

export interface ReviewDeadline {
  /** 「09.22까지」 · 「09.21 월요일까지」 · 「오늘까지」 · 「1일 지남」 */
  text: string;
  tone: ReviewDeadlineTone;
}

/** 시각 → 한국 날짜 0시(날짜끼리만 비교하도록 UTC로 고정) */
function toKstDate(moment: Dayjs): Dayjs {
  return dayjs.utc(moment.utcOffset(KST_OFFSET_MINUTES).format(DATE_KEY));
}

export function todayInKst(): Dayjs {
  return toKstDate(dayjs());
}

function isBusinessDay(date: Dayjs, holidays: ReadonlySet<string>) {
  const day = date.day();
  return day !== 0 && day !== 6 && !holidays.has(date.format(DATE_KEY));
}

function addBusinessDays(
  from: Dayjs,
  days: number,
  holidays: ReadonlySet<string>
): Dayjs {
  let date = from;
  let left = days;
  while (left > 0) {
    date = date.add(1, "day");
    if (isBusinessDay(date, holidays)) {
      left -= 1;
    }
  }
  return date;
}

export function getReviewDeadline(
  submittedAt: string | null,
  holidays: ReadonlySet<string>,
  today: Dayjs
): ReviewDeadline | null {
  if (!submittedAt) {
    return null;
  }
  const submitted = parseServerDateTime(submittedAt);
  if (!submitted.isValid()) {
    return null;
  }

  const deadline = addBusinessDays(
    toKstDate(submitted),
    REVIEW_BUSINESS_DAYS,
    holidays
  );
  const overdueDays = today.diff(deadline, "day");
  if (overdueDays > 0) {
    return { text: `${overdueDays}일 지남`, tone: "over" };
  }
  if (overdueDays === 0) {
    return { text: "오늘까지", tone: "near" };
  }
  if (addBusinessDays(today, 1, holidays).isSame(deadline)) {
    return {
      text: `${deadline.format("MM.DD")} ${WEEKDAYS[deadline.day()]}요일까지`,
      tone: "near",
    };
  }
  return { text: `${deadline.format("MM.DD")}까지`, tone: "normal" };
}
