import { toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";

/** 멈춘 기한을 오늘 다시 세면 언제까지인가 — 서버처럼 멈춘 날수만큼 민다. 멈추기 전에 지난 기한은 그대로라 null */
export function resumedDueAt(dueAt: string, pausedAt: string) {
  const due = parseServerDateTime(dueAt);
  const paused = parseServerDateTime(pausedAt);
  if (due.isBefore(paused)) return null;
  const days = toKstDate(dayjs()).diff(toKstDate(paused), "day");
  return toKstDate(due).add(days, "day").format("MM.DD");
}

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
