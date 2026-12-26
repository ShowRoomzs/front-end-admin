import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 달력 날짜로 센 남은 날 — 오늘 0 · 어제 -1 */
function daysLeft(dueAt: string) {
  return parseServerDateTime(dueAt)
    .startOf("day")
    .diff(dayjs().startOf("day"), "day");
}

export interface DueText {
  text: string;
  isOver: boolean;
}

/**
 * 서버가 내려 준 기한 → 「08.19까지」 · 「오늘까지」 · 지나면 「2일 지남」(DS 14장).
 * 기한은 그날 23:59까지라 날짜가 바뀌어야 지난 것이다.
 */
export function formatDue(dueAt: string): DueText {
  const left = daysLeft(dueAt);
  if (left < 0) return { text: `${-left}일 지남`, isOver: true };
  if (left === 0) return { text: "오늘까지", isOver: false };
  return {
    text: `${parseServerDateTime(dueAt).format("MM.DD")}까지`,
    isOver: false,
  };
}

/** 요약 안 — 「08.12 수요일까지」 */
export function formatDueDay(dueAt: string): string {
  const due = parseServerDateTime(dueAt);
  return `${due.format("MM.DD")} ${WEEKDAYS[due.day()]}요일까지`;
}

/** 이력 · 메모 시각 — 올해면 「08.05 14:20」, 지난해부터는 연도를 붙인다 */
export function formatEventTime(at: string | null): string {
  if (!at) return "";
  const time = parseServerDateTime(at);
  return time.format(
    time.isSame(dayjs(), "year") ? "MM.DD HH:mm" : "YYYY.MM.DD HH:mm"
  );
}
