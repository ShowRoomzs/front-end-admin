import {
  ACTIVITY_METRICS,
  PART_TEXT,
  PERCENT_METRICS,
} from "@/features/metrics/constants/metrics";
import type {
  AdminMetrics,
  Metric,
  MetricFigure,
  MetricsPeriod,
} from "@/features/metrics/types";

export function round1(value: number) {
  return Math.round(value * 10 + 1e-7) / 10;
}

export function formatCount(value: number) {
  return Math.round(value).toLocaleString("ko-KR");
}

/** 단위를 뺀 숫자 */
export function formatNumber(
  { valueType }: Pick<Metric, "valueType">,
  value: number
) {
  return valueType === "RATE" || valueType === "RATIO"
    ? round1(value).toFixed(1)
    : formatCount(value);
}

export function formatFigure(metric: Metric, figure: MetricFigure) {
  const { value, detail } = figure;
  if (value === null) return "—";
  if (metric.key === "NEW_ONBOARDING" && detail) {
    return `${formatCount(detail.brands ?? 0)}곳 · ${formatCount(detail.creators ?? 0)}명`;
  }
  return `${formatNumber(metric, value)}${metric.unit}`;
}

/** 「1,650건 중 38건」 */
export function formatPart({ key }: Metric, figure: MetricFigure) {
  const { numerator, denominator } = figure;
  const text = PART_TEXT[key];
  if (!text || figure.value === null) return "";
  if (numerator === null || denominator === null) return "";
  return text
    .replace("{d}", formatCount(denominator))
    .replace("{n}", formatCount(numerator));
}

function shortWon(value: number) {
  if (value >= 1e8) return `${round1(value / 1e8)}억원`;
  if (value >= 1e4) return `${formatCount(value / 1e4)}만원`;
  return `${formatCount(value)}원`;
}

export interface DeltaText {
  /** 왼쪽 목록 — 「▲ 10.5%」. 차이가 없으면 빈 글자 */
  short: string;
  /** 오른쪽 — 「▲ 5,639,640원 (10.5%)」 · 「변화 없음」 */
  full: string;
}

/** 증감 적는 법(시안 21 화면 규칙) — 신규 입점은 적지 않는다 */
export function formatDelta(
  metric: Metric,
  delta: number | null,
  percent: number | null
): DeltaText {
  if (metric.key === "NEW_ONBOARDING" || delta === null) {
    return { short: "", full: "" };
  }
  if (!delta) return { short: "", full: "변화 없음" };
  const arrow = delta > 0 ? "▲" : "▼";
  const size = Math.abs(delta);
  const unit = metric.valueType === "RATE" ? "%p" : metric.unit;
  const sizeText = `${formatNumber(metric, size)}${unit}`;
  const percentText =
    percent === null ? "" : `${Math.abs(percent).toFixed(1)}%`;
  // 왼쪽 목록은 자리가 좁아 큰 금액은 만 · 억으로 줄인다
  const shortSize = metric.valueType === "AMOUNT" ? shortWon(size) : sizeText;
  return {
    short: `${arrow} ${percentText || shortSize}`,
    full: `${arrow} ${sizeText}${percentText && ` (${percentText})`}`,
  };
}

/** 막대 하나의 증감 — 서버는 기간 전체의 차이만 준다. 앞이 10 미만이거나 10배 넘게 늘면 %를 적지 않는다 */
export function comparePoint(
  metric: Metric,
  current: MetricFigure,
  previous: MetricFigure
) {
  if (current.value === null || previous.value === null) return "";
  const delta = round1(round1(current.value) - round1(previous.value));
  const percent = Math.abs((delta / previous.value) * 100);
  const hasPercent =
    PERCENT_METRICS.includes(metric.key) &&
    previous.value >= 10 &&
    percent < 1000;
  return formatDelta(metric, delta, hasPercent ? percent : null).full;
}

/** 서비스를 열기 전 — 주문 · 가입 · 계약 · 입점이 하나도 없다 */
export function isBlank(data: AdminMetrics, side: "current" | "previous") {
  return data.metrics
    .filter(({ key }) => ACTIVITY_METRICS.includes(key))
    .every((metric) => !metric[side]?.value);
}

/** 견줄 앞 기간 — 서버에 서비스를 연 날이 없으면 숫자가 하나도 없는 기간을 연 날 앞으로 본다 */
export function getCompare(data: AdminMetrics) {
  return isBlank(data, "previous") ? null : data.compare;
}

/** 「8월 같은 기간」 · 「앞 주 같은 요일까지」 · 「앞 27일」 */
export function compareLabel(isWeek: boolean, compare: MetricsPeriod) {
  if (!compare.partial) return compare.label;
  return `${compare.label}${isWeek ? " 같은 요일까지" : " 같은 기간"}`;
}

/** 서버 글의 옛 이름을 지금 이름으로(결정 7-144) */
export function renameFee(text: string) {
  return text
    .replace("고정 지급비", "원고료(고정 지급)")
    .replace("처리할 일", "할 일");
}
