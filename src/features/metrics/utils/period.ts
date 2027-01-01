import { todayInKst } from "@/common/utils/dueText";
import type {
  AdminMetrics,
  MetricsPeriod,
  MetricsPeriodParams,
  MetricsPeriodType,
} from "@/features/metrics/types";
import { compareLabel } from "@/features/metrics/utils/figures";

/*
  기간 계산 — 모두 한국 날짜(하루 = 1인 정수)로 한다.
  기준은 언제나 어제까지(오늘 숫자는 홈에서 본다).
*/

/** 주 · 월 · 분기 · 연 · 직접 선택 */
export type PeriodUnit = "w" | "m" | "q" | "y" | "c";

export const PERIOD_UNITS: Array<{ value: PeriodUnit; label: string }> = [
  { value: "w", label: "주" },
  { value: "m", label: "월" },
  { value: "q", label: "분기" },
  { value: "y", label: "연" },
  { value: "c", label: "직접 선택" },
];

export const MAX_CUSTOM_DAYS = 365;

const DAY_MS = 86_400_000;
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function dateOf(day: number) {
  return new Date(day * DAY_MS);
}

export function dayOf(year: number, month: number, date: number) {
  return Math.round(Date.UTC(year, month, date) / DAY_MS);
}

export function parseDay(value: string | null | undefined): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const day = dayOf(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return formatIso(day) === value ? day : null;
}

export function formatIso(day: number) {
  return dateOf(day).toISOString().slice(0, 10);
}

/** 09.18 */
export function formatMd(day: number) {
  return formatIso(day).slice(5).replace("-", ".");
}

/** 2026.09.18 */
export function formatYmd(day: number) {
  return formatIso(day).replaceAll("-", ".");
}

export function weekdayOf(day: number) {
  return WEEKDAYS[dateOf(day).getUTCDay()];
}

export function getYesterday() {
  const today = todayInKst();
  return dayOf(today.year(), today.month(), today.date()) - 1;
}

/** 그 주 월요일 */
export function mondayOf(day: number) {
  return day - ((dateOf(day).getUTCDay() + 6) % 7);
}

export interface Period {
  unit: PeriodUnit;
  /** 달력에서 그 기간 전체 */
  start: number;
  end: number;
  /** 실제로 센 마지막 날 — 끝나지 않은 기간은 어제 */
  lastDay: number;
  name: string;
}

export function getPeriod(
  unit: Exclude<PeriodUnit, "c">,
  day: number,
  yesterday: number
): Period {
  const date = dateOf(day);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  let start: number;
  let end: number;
  let name: string;
  if (unit === "w") {
    start = mondayOf(day);
    end = start + 6;
    name = `${formatMd(start)} ~ ${formatMd(end)}`;
  } else if (unit === "m") {
    start = dayOf(year, month, 1);
    end = dayOf(year, month + 1, 0);
    name = `${year}년 ${month + 1}월`;
  } else if (unit === "q") {
    const quarter = Math.floor(month / 3);
    start = dayOf(year, quarter * 3, 1);
    end = dayOf(year, quarter * 3 + 3, 0);
    name = `${year}년 ${quarter + 1}분기`;
  } else {
    start = dayOf(year, 0, 1);
    end = dayOf(year, 12, 0);
    name = `${year}년`;
  }
  return { unit, start, end, lastDay: Math.min(end, yesterday), name };
}

export function getCustomPeriod(from: number, to: number): Period {
  return {
    unit: "c",
    start: from,
    end: to,
    lastDay: to,
    name: `${formatYmd(from)} ~ ${formatMd(to)}`,
  };
}

/** 제목 줄의 작은 글자 — 센 날짜와 견주는 기간 */
export function periodNote(
  period: Period,
  { period: counted, serviceOpenDate }: AdminMetrics,
  compare: MetricsPeriod | null
) {
  const start = Math.max(
    period.start,
    parseDay(serviceOpenDate) ?? period.start
  );
  const isWeek = period.unit === "w";
  const parts: Array<string> = [];
  if (period.unit !== "c" && (counted.partial || start > period.start)) {
    parts.push(`${formatMd(start)} ~ ${formatMd(period.lastDay)}`);
  }
  if (compare) {
    const [from, to] = [compare.from, compare.to].map((day) =>
      day.slice(5).replace("-", ".")
    );
    const particle = isWeek && compare.partial ? "와" : "과";
    parts.push(
      `${compareLabel(isWeek, compare)}(${from} ~ ${to})${particle} 비교`
    );
  }
  return parts.join(" · ");
}

/** 고를 수 있는 가장 앞 날 — 서비스를 연 날을 모르면 지난해 1월 1일 */
export function getFirstDay(
  yesterday: number,
  serviceOpenDate?: string | null
) {
  return (
    parseDay(serviceOpenDate) ??
    dayOf(dateOf(yesterday).getUTCFullYear() - 1, 0, 1)
  );
}

/** 기간 이름을 누르면 나오는 목록 — 최근 것부터 */
export function listPeriods(
  unit: Exclude<PeriodUnit, "c">,
  yesterday: number,
  firstDay: number
): Array<Period> {
  const periods: Array<Period> = [];
  let day = yesterday;
  while (day >= firstDay) {
    const period = getPeriod(unit, day, yesterday);
    periods.push(period);
    day = period.start - 1;
  }
  return periods;
}

const PERIOD_TYPES: Record<Exclude<PeriodUnit, "c">, MetricsPeriodType> = {
  w: "WEEK",
  m: "MONTH",
  q: "QUARTER",
  y: "YEAR",
};

export function toPeriodParams(period: Period): MetricsPeriodParams {
  return period.unit === "c"
    ? {
        periodType: "CUSTOM",
        from: formatIso(period.start),
        to: formatIso(period.end),
      }
    : {
        periodType: PERIOD_TYPES[period.unit],
        date: formatIso(period.lastDay),
      };
}
