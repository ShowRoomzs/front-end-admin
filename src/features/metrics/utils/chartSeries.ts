import { parseServerDateTime } from "@/common/utils/formatDate";
import type { MetricId } from "@/features/metrics/constants/metrics";
import type { MetricsByTab } from "@/features/metrics/services/adminMetricsService";
import type { MetricsPoint, MetricsTab } from "@/features/metrics/types";
import { dateOf, dayOf, mondayOf } from "@/features/metrics/utils/period";
import type { Period, PreviousPeriod } from "@/features/metrics/utils/period";

/** 일별 · 주별 · 월별 · 누적 */
export type BarUnit = "d" | "w" | "m" | "c";

export const BAR_UNIT_LABEL: Record<BarUnit, string> = {
  d: "일별",
  w: "주별",
  m: "월별",
  c: "누적",
};

export interface DayRange {
  from: number;
  to: number;
}

export interface ChartSeries {
  unit: BarUnit;
  bars: Array<DayRange>;
  /** 아직 오지 않은 칸은 null */
  values: Array<number | null>;
  previousBars: Array<DayRange>;
  previousValues: Array<number | null>;
}

/** 서버가 그래프로 주는 숫자 — 나머지는 「준비 중」(AI-40) */
const CHART_TABS: Partial<Record<MetricId, MetricsTab>> = {
  gmv: "CORE",
  con: "SUPPLY",
  buy: "DEMAND",
};

interface DayPoint {
  day: number;
  value: number;
}

interface PointSet {
  unit: string;
  points: Array<DayPoint>;
}

function toDayPoints(points: Array<MetricsPoint>): Array<DayPoint> {
  return points.map((point) => {
    // 칸의 시작은 한국 날짜 0시를 UTC로 바꾼 값이다
    const date = parseServerDateTime(point.bucket).utcOffset(9);
    return {
      day: dayOf(date.year(), date.month(), date.date()),
      value: point.value,
    };
  });
}

export function readPoints(
  data: MetricsByTab,
  id: MetricId,
  side: "current" | "previous"
): PointSet | null {
  const tab = CHART_TABS[id];
  if (!tab) return null;
  const { chart } = data[tab];
  return {
    unit: chart.unit,
    points: toDayPoints(
      side === "current" ? chart.points : (chart.comparePoints ?? [])
    ),
  };
}

/** 시안의 「기간마다 고를 수 있는 막대 단위」 — 맨 앞이 처음 보이는 것 */
function designUnits(period: Period): Array<BarUnit> {
  const length = period.end - period.start + 1;
  if (period.unit === "w") return ["d"];
  if (period.unit === "m") return ["d", "w"];
  if (period.unit === "q") return ["w", "m"];
  if (period.unit === "y") return ["m"];
  if (length <= 14) return ["d"];
  if (length <= 45) return ["d", "w"];
  if (length <= 120) return ["w", "m", "d"];
  return ["m"];
}

/** 그중 서버가 준 칸으로 정확히 그릴 수 있는 것만 */
export function getBarUnits(
  id: MetricId,
  period: Period,
  pointSet: PointSet | null
): Array<BarUnit> {
  if (!pointSet) return [];
  const length = period.end - period.start + 1;
  if (id === "gmv") {
    if (pointSet.unit === "MONTH") return ["m"];
    if (pointSet.unit !== "DAY") return [];
    const units = designUnits(period);
    return length > 6 ? [...units, "c"] : units;
  }
  // 같은 사람은 한 번만 세므로 날짜별 값을 더해 주별로 만들 수 없다
  if (id === "buy") {
    if (pointSet.unit === "DAY") return ["d"];
    return pointSet.unit === "MONTH" ? ["m"] : [];
  }
  // 계약 성립 — 짧은 기간은 「최근 8주」를 그려야 하는데 서버에 없다
  if (length <= 14) return [];
  if (pointSet.unit === "WEEK") return ["w"];
  return pointSet.unit === "MONTH" ? ["m"] : [];
}

/** 기간을 막대로 나눈다 — 주는 월요일부터, 처음과 끝에서 잘린 주는 잘린 만큼만 */
function split(from: number, to: number, unit: BarUnit): Array<DayRange> {
  const ranges: Array<DayRange> = [];
  let day = from;
  while (day <= to) {
    let last = day;
    if (unit === "w") last = mondayOf(day) + 6;
    if (unit === "m") {
      const date = dateOf(day);
      last = dayOf(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
    }
    last = Math.min(last, to);
    ranges.push({ from: day, to: last });
    day = last + 1;
  }
  return ranges;
}

function sumIn(points: Array<DayPoint>, range: DayRange) {
  return points
    .filter((point) => point.day >= range.from && point.day <= range.to)
    .reduce((sum, point) => sum + point.value, 0);
}

function accumulate(values: Array<number | null>) {
  let total = 0;
  return values.map((value) => (value == null ? null : (total += value)));
}

const UNIT_OF_SERVER: Record<string, BarUnit> = { WEEK: "w", MONTH: "m" };

/** 이 칸들로 그 단위를 만들 수 있는지 — 일별이면 무엇이든, 아니면 같은 단위만 */
function canDraw(pointSet: PointSet, unit: BarUnit) {
  return pointSet.unit === "DAY" || UNIT_OF_SERVER[pointSet.unit] === unit;
}

export function buildSeries(params: {
  unit: BarUnit;
  period: Period;
  previous: PreviousPeriod | null;
  current: PointSet;
  before: PointSet | null;
}): ChartSeries {
  const { unit, period, previous, current, before } = params;
  const bars = split(period.start, period.end, unit);
  let values = bars.map((bar) =>
    bar.from > period.lastDay ? null : sumIn(current.points, bar)
  );

  let previousBars: Array<DayRange> = [];
  // 서버의 주 단위 칸은 요일로 잘려 있어 앞 기간의 「같은 날짜」와 맞지 않는다 — 견주는 선을 긋지 않는다
  if (previous && before && canDraw(before, unit) && before.unit !== "WEEK") {
    if (unit === "w") {
      previousBars = bars
        .map((bar, index) => ({
          from: previous.start + bar.from - period.start,
          to:
            index === bars.length - 1 && previous.isWhole
              ? previous.lastDay
              : Math.min(
                  previous.lastDay,
                  previous.start + bar.to - period.start
                ),
        }))
        .filter((bar) => bar.from <= previous.lastDay);
    } else {
      previousBars = split(previous.start, previous.lastDay, unit);
    }
  }
  let previousValues: Array<number | null> = previousBars.map((bar) =>
    sumIn(before?.points ?? [], bar)
  );
  if (unit === "c") {
    values = accumulate(values);
    previousValues = accumulate(previousValues);
  }
  return { unit, bars, values, previousBars, previousValues };
}

/** 눈금 맨 위 값 — 위로 둥근 수 */
export function niceMax(max: number) {
  if (max <= 0) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find(
    (item) => item * power >= max - 1e-9
  );
  return Math.max(2, (step ?? 10) * power);
}
