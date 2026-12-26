import { parseServerDateTime } from "@/common/utils/formatDate";
import type { AdminHomeScheduleItem } from "@/features/home/types";
import type { Dayjs } from "dayjs";

/** 달력 점 — 오픈 · 종료 · 지급 · 마감 */
export type ScheduleGroup = "OPEN" | "END" | "PAYOUT" | "DUE";

export const SCHEDULE_GROUPS: Array<{
  value: ScheduleGroup;
  label: string;
  /** 시안 점 색 */
  dotClass: string;
}> = [
  { value: "OPEN", label: "오픈", dotClass: "bg-sz-accent-500" },
  { value: "END", label: "종료", dotClass: "bg-sz-n-500" },
  { value: "PAYOUT", label: "지급", dotClass: "bg-[#2F9E6E]" },
  { value: "DUE", label: "마감", dotClass: "bg-[#D29A2E]" },
];

export const FAILED_DOT = "bg-sz-danger-text";

export function groupOf(item: AdminHomeScheduleItem): ScheduleGroup {
  switch (item.kind) {
    case "GROUP_BUY_OPEN":
      return "OPEN";
    case "GROUP_BUY_END":
      return "END";
    case "SETTLEMENT_PAYOUT":
      return "PAYOUT";
    default:
      return "DUE";
  }
}

export function isFailed(item: AdminHomeScheduleItem) {
  return item.status?.tone === "danger";
}

export function dotOf(item: AdminHomeScheduleItem) {
  if (isFailed(item)) return FAILED_DOT;
  const group = groupOf(item);
  return SCHEDULE_GROUPS.find((g) => g.value === group)!.dotClass;
}

/** 그날의 점 — 종류마다 하나, 실패가 있는 종류는 빨강 */
export function dotsOf(items: Array<AdminHomeScheduleItem>) {
  return SCHEDULE_GROUPS.flatMap((group) => {
    const mine = items.filter((item) => groupOf(item) === group.value);
    if (mine.length === 0) return [];
    return [mine.some(isFailed) ? FAILED_DOT : group.dotClass];
  });
}

/** 종류를 왼쪽 칸에 따로 적으므로 서버 제목의 앞말을 줄인다 — 「공구 오픈 · X」 → 「X」 */
export function scheduleTitle(item: AdminHomeScheduleItem) {
  return item.title
    .replace(/^공구 (?:오픈|종료) · /, "")
    .replace(/^정산 확인 마감 · /, "정산 확인 · ")
    .replace(/^조정 협의 기한 · /, "조정 협의 · ")
    .replace(/^직권 중단 집행 예정 · /, "직권 중단 집행 · ");
}

export function scheduleDetail(item: AdminHomeScheduleItem) {
  return item.detail?.replace(/^합계 /, "") ?? "";
}

export const dateKey = (date: Dayjs) => date.format("YYYY-MM-DD");

/** 날짜별로 묶는다(시각 순) */
export function byDate(items: Array<AdminHomeScheduleItem>) {
  const map = new Map<string, Array<AdminHomeScheduleItem>>();
  [...items]
    .sort((a, b) => a.time.localeCompare(b.time))
    .forEach((item) => {
      const key = dateKey(parseServerDateTime(item.time));
      map.set(key, [...(map.get(key) ?? []), item]);
    });
  return map;
}

/** 달력 한 화면 — 그 달 1일이 든 주의 일요일부터 말일이 든 주의 토요일까지(최대 6주) */
export function monthGrid(month: Dayjs) {
  const first = month.startOf("month");
  const start = first.subtract(first.day(), "day");
  const last = month.endOf("month").startOf("day");
  const count = last.diff(start, "day") + 1 + (6 - last.day());
  return Array.from({ length: count }, (_, index) => start.add(index, "day"));
}

/** 「오늘」 「11일 뒤」 「3일 전」 */
export function relativeDay(date: Dayjs, today: Dayjs) {
  const gap = date.startOf("day").diff(today.startOf("day"), "day");
  if (gap === 0) return "오늘";
  return gap > 0 ? `${gap}일 뒤` : `${-gap}일 전`;
}
