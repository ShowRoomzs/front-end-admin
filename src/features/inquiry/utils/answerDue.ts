import {
  addBusinessDays,
  describeDueDate,
  toKstDate,
  type DueTone,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs, { type Dayjs } from "dayjs";

/*
  답변 기한 — 서버가 아직 내려 주지 않아(AJ-26 · AJ-1) 접수 시각에서 센다.
  · 1:1 문의: 접수하고 24시간. 주말과 공휴일은 뺀다. 쉬는 날 들어온 문의는 다음 영업일 안에
  · 이용 정지 이의 · 브랜드에 확인을 요청한 문의: 접수일 + 3영업일
*/

const KST_OFFSET_MINUTES = 9 * 60;
const NO_HOLIDAYS: ReadonlySet<string> = new Set();
const REVIEW_BUSINESS_DAYS = 3;

export interface AnswerDue {
  /** 정렬에 쓰는 기한 시각 */
  at: number;
  /** 목록 — 「09.21까지」 · 「오늘까지」 · 「2시간 지남」 · 「1영업일 지남」 */
  text: string;
  /** 상세 — 「09.21 12:20까지」 */
  dateText: string;
  tone: DueTone;
}

export function getReviewDueDate(
  createdAt: string,
  holidays: ReadonlySet<string> | null
): Dayjs {
  return addBusinessDays(
    toKstDate(parseServerDateTime(createdAt)),
    REVIEW_BUSINESS_DAYS,
    holidays ?? NO_HOLIDAYS
  );
}

export function getAnswerDue(
  inquiry: { createdAt: string; sanctionAppeal: boolean },
  holidays: ReadonlySet<string> | null,
  isBrandChecked = false
): AnswerDue {
  const known = holidays ?? NO_HOLIDAYS;

  if (inquiry.sanctionAppeal || isBrandChecked) {
    const date = getReviewDueDate(inquiry.createdAt, holidays);
    return describe(date, null, holidays);
  }

  const received = parseServerDateTime(inquiry.createdAt).utcOffset(
    KST_OFFSET_MINUTES
  );
  const receivedDate = toKstDate(received);
  // 전날에서 하루를 세어 그날이면 영업일에 들어온 문의다
  const isReceivedOnBusinessDay = addBusinessDays(
    receivedDate.subtract(1, "day"),
    1,
    known
  ).isSame(receivedDate, "day");
  const date = addBusinessDays(receivedDate, 1, known);
  return describe(
    date,
    isReceivedOnBusinessDay ? received.format("HH:mm") : null,
    holidays
  );
}

/** `time`이 없으면 그날 끝까지다 */
function describe(
  date: Dayjs,
  time: string | null,
  holidays: ReadonlySet<string> | null
): AnswerDue {
  const day = date.format("YYYY-MM-DD");
  const at = dayjs(`${day}T${time ?? "23:59"}:${time ? "00" : "59"}+09:00`);
  const due = describeDueDate(date, "business", holidays);
  const dateText = `${[due.date, time].filter(Boolean).join(" ")}까지`;
  const minutes = dayjs().diff(at, "minute");

  if (due.tone !== "over" && minutes >= 0) {
    return {
      at: at.valueOf(),
      text:
        minutes < 60
          ? `${Math.max(1, minutes)}분 지남`
          : `${Math.floor(minutes / 60)}시간 지남`,
      dateText,
      tone: "over",
    };
  }
  return { at: at.valueOf(), text: due.text, dateText, tone: due.tone };
}
