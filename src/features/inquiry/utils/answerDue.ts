import {
  describeDueDate,
  getBusinessDueDate,
  toKstDate,
  type DueTone,
} from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs, { type Dayjs } from "dayjs";

const KST_OFFSET_MINUTES = 9 * 60;
const REVIEW_BUSINESS_DAYS = 3;

export interface AnswerDue {
  /** 목록 — 「09.21까지」 · 「오늘까지」 · 「2시간 지남」 · 「1영업일 지남」 */
  text: string;
  /** 상세 — 「09.21 12:20까지」 */
  dateText: string;
  tone: DueTone;
}

/** 브랜드에 확인을 요청하면 바뀔 기한 — 접수일 + 3영업일. 요청한 뒤에는 서버의 `dueAt`이 이 값이다 */
export function getReviewDueDate(
  createdAt: string,
  holidays: ReadonlySet<string> | null
): Dayjs {
  return getBusinessDueDate(createdAt, REVIEW_BUSINESS_DAYS, holidays);
}

/** 보통 문의는 몇 시까지인지, 이의 · 정지 의견 · 브랜드 확인은 그날 끝(23:59)이라 날짜만 적는다 */
export function getAnswerDue(
  inquiry: { dueAt: string },
  holidays: ReadonlySet<string> | null
): AnswerDue {
  const at = parseServerDateTime(inquiry.dueAt).utcOffset(KST_OFFSET_MINUTES);
  const time = at.format("HH:mm");
  const due = describeDueDate(toKstDate(at), "business", holidays);
  const dateText = `${[due.date, time !== "23:59" && time].filter(Boolean).join(" ")}까지`;
  const minutes = dayjs().diff(at, "minute");

  if (due.tone !== "over" && minutes >= 0) {
    return {
      text:
        minutes < 60
          ? `${Math.max(1, minutes)}분 지남`
          : `${Math.floor(minutes / 60)}시간 지남`,
      dateText,
      tone: "over",
    };
  }
  return { text: due.text, dateText, tone: due.tone };
}
