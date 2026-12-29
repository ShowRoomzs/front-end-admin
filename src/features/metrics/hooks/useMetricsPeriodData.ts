import { useMetricsRange } from "@/features/metrics/hooks/useAdminMetrics";
import type { MetricsRange } from "@/features/metrics/services/adminMetricsService";
import {
  isBeforeService,
  readValues,
} from "@/features/metrics/utils/metricValues";
import { dateOf, dayOf, formatIso } from "@/features/metrics/utils/period";
import type { Period, PreviousPeriod } from "@/features/metrics/utils/period";

export function customRange(from: number, to: number): MetricsRange {
  return { preset: "CUSTOM", from: formatIso(from), to: formatIso(to) };
}

/** 서버의 「이번 달」이 화면의 이번 달 · 앞 달 같은 날짜까지와 똑같이 세는지 */
function isServerThisMonth(period: Period, yesterday: number) {
  if (period.unit !== "m" || period.lastDay !== yesterday) return false;
  const today = dateOf(yesterday + 1);
  const start = dateOf(period.start);
  const daysInPreviousMonth = dateOf(
    dayOf(start.getUTCFullYear(), start.getUTCMonth(), 0)
  ).getUTCDate();
  return today.getUTCDate() <= daysInPreviousMonth;
}

/** 서버가 견주는 「직전 같은 길이」가 화면의 앞 기간과 같은지 */
function isServerPrevious(period: Period, previous: PreviousPeriod) {
  return (
    previous.lastDay === period.start - 1 &&
    previous.lastDay - previous.start === period.lastDay - period.start
  );
}

/**
 * 한 기간의 숫자와 앞 기간의 숫자. 서버가 견주는 기간이 화면과 다르면(다 지난 달 · 진행 중인 주 · 분기 · 연)
 * 앞 기간을 따로 묻는다 — 이번 기간이 온 다음에 부르고, 요청은 늘 한 번에 하나다.
 */
export function useMetricsPeriodData(
  period: Period,
  previous: PreviousPeriod,
  yesterday: number
) {
  const usesThisMonth = isServerThisMonth(period, yesterday);
  const hasServerPrevious = usesThisMonth || isServerPrevious(period, previous);

  const current = useMetricsRange(
    usesThisMonth ? { preset: "M1" } : customRange(period.start, period.lastDay)
  );
  const before = useMetricsRange(
    !hasServerPrevious && current.isSuccess
      ? customRange(previous.start, previous.lastDay)
      : null
  );

  const values = current.data ? readValues(current.data, "current") : null;
  let previousValues = null;
  if (hasServerPrevious && current.data) {
    previousValues = readValues(current.data, "previous");
  } else if (before.data) {
    previousValues = readValues(before.data, "current");
  }
  const isFirstPeriod =
    previousValues !== null && isBeforeService(previousValues);

  return {
    current,
    before,
    values,
    /** 견줄 앞 기간이 없으면 null */
    previousValues: isFirstPeriod ? null : previousValues,
    isFirstPeriod,
    isPreviousPending: !hasServerPrevious && before.isFetching,
    previousSource: hasServerPrevious
      ? { data: current.data ?? null, side: "previous" as const }
      : { data: before.data ?? null, side: "current" as const },
  };
}
