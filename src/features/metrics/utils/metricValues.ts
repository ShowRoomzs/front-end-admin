import { METRICS, METRIC_IDS } from "@/features/metrics/constants/metrics";
import type { MetricId } from "@/features/metrics/constants/metrics";
import type { MetricsByTab } from "@/features/metrics/services/adminMetricsService";
import type { MetricsRow } from "@/features/metrics/types";

/** 숫자 하나의 값 */
export interface MetricValue {
  /** 계산할 수 없으면 null */
  value: number | null;
  /** 비율의 해당 · 전체 */
  part: number | null;
  whole: number | null;
  /** 나눠 적는 숫자(신규 입점 「1곳 · 3명」) */
  text: string | null;
}

export type MetricValues = Record<MetricId, MetricValue>;

const EMPTY: MetricValue = { value: null, part: null, whole: null, text: null };

export function round1(value: number) {
  return Math.round(value * 10 + 1e-7) / 10;
}

export function formatCount(value: number) {
  return Math.round(value).toLocaleString("ko-KR");
}

function parseCount(text: string | null) {
  const [part, whole] = (text ?? "")
    .split("/")
    .map((piece) => Number(piece.replaceAll(",", "").trim()));
  return Number.isFinite(part) && Number.isFinite(whole)
    ? { part, whole }
    : { part: null, whole: null };
}

export function findRow(data: MetricsByTab, key: string): MetricsRow | null {
  for (const metrics of Object.values(data)) {
    const row = [...metrics.rows, ...(metrics.cards ?? [])].find(
      (item) => item.key === key
    );
    if (row) return row;
  }
  return null;
}

/** 응답에서 숫자 18개를 꺼낸다 — side가 previous면 서버가 같이 센 앞 기간 값 */
export function readValues(
  data: MetricsByTab,
  side: "current" | "previous"
): MetricValues {
  const entries = METRIC_IDS.map((id): [MetricId, MetricValue] => {
    const { serverKey } = METRICS[id];
    if (!serverKey) {
      const { total, delta } = data.SUPPLY.chart;
      return [
        id,
        { ...EMPTY, value: side === "current" ? total : total - delta },
      ];
    }
    const row = findRow(data, serverKey);
    if (!row) return [id, EMPTY];
    const isCurrent = side === "current";
    return [
      id,
      {
        value: isCurrent ? row.current : row.previous,
        ...parseCount(isCurrent ? row.currentCount : row.previousCount),
        text: isCurrent ? row.currentBreakdown : row.previousBreakdown,
      },
    ];
  });
  return Object.fromEntries(entries) as MetricValues;
}

/** 서비스를 열기 전 기간 — 주문 · 가입 · 계약 · 입점이 하나도 없으면 견줄 앞 기간이 없는 것으로 본다 */
export function isBeforeService(values: MetricValues) {
  return (["ord", "join", "con", "new"] as const).every(
    (id) => !values[id].value
  );
}

function hasDecimal(id: MetricId) {
  return Boolean(METRICS[id].isRate) || id === "roi";
}

/** 단위를 뺀 숫자 */
export function formatNumberOnly(id: MetricId, value: number) {
  return hasDecimal(id) ? round1(value).toFixed(1) : formatCount(value);
}

export function formatValue(id: MetricId, metric: MetricValue) {
  // 신규 가입의 경로별 글은 길어 목록에 적지 않는다
  if (id === "new" && metric.text) return metric.text;
  if (metric.value == null) return "—";
  return `${formatNumberOnly(id, metric.value)}${METRICS[id].unit}`;
}

/** 「1,650건 중 38건」 */
export function formatPart(id: MetricId, metric: MetricValue) {
  const { countText } = METRICS[id];
  if (!countText || metric.part == null || metric.whole == null) return "";
  return countText
    .replace("{d}", formatCount(metric.whole))
    .replace("{n}", formatCount(metric.part));
}

function shortWon(value: number) {
  if (value >= 1e8) return `${round1(value / 1e8)}억원`;
  if (value >= 1e4) return `${formatCount(value / 1e4)}만원`;
  return `${formatCount(value)}원`;
}

export interface DeltaView {
  /** 왼쪽 목록 — 「▲ 10.5%」. 차이가 없으면 빈 글자 */
  short: string;
  /** 오른쪽 — 「▲ 5,639,640원 (10.5%)」 · 「변화 없음」 */
  full: string;
  /** 나쁜 쪽으로 움직였고 우연으로 보기 어려울 때만 */
  isBad: boolean;
}

const NO_DELTA: DeltaView = { short: "", full: "", isBad: false };

/** 증감 적는 법 · 빨강 기준(시안 21 화면 규칙) */
export function getDelta(
  id: MetricId,
  current: MetricValue,
  previous: MetricValue | null
): DeltaView {
  if (id === "new" || current.value == null || previous?.value == null) {
    return NO_DELTA;
  }
  const { unit, isRate, isBadWhenUp, hasPercent } = METRICS[id];
  const before = previous.value;
  const delta = hasDecimal(id)
    ? round1(round1(current.value) - round1(before))
    : current.value - before;
  if (!delta) return { short: "", full: "변화 없음", isBad: false };

  const arrow = delta > 0 ? "▲" : "▼";
  const size = Math.abs(delta);
  const percent = before ? round1((size / before) * 100) : null;
  let sizeText = `${formatCount(size)}${unit}`;
  if (isRate) sizeText = `${size.toFixed(1)}%p`;
  else if (id === "roi") sizeText = `${size.toFixed(1)}배`;

  const showsPercent =
    hasPercent && before >= 10 && percent != null && percent < 1000;
  const percentText = showsPercent ? `${percent.toFixed(1)}%` : "";

  let isBad = isBadWhenUp ? delta > 0 : delta < 0;
  if (isRate) {
    if (size < 1 || Math.min(current.whole ?? 0, previous.whole ?? 0) < 10) {
      isBad = false;
    }
  } else if (hasPercent || id === "roi") {
    if (percent != null && percent < 5) isBad = false;
  } else if (Math.max(current.value, before) < 10) {
    isBad = false;
  }

  // 왼쪽 목록은 자리가 좁아 큰 금액은 만 · 억으로 줄인다
  const shortSize = unit === "원" ? shortWon(size) : sizeText;

  return {
    short: `${arrow} ${percentText || shortSize}`,
    full: `${arrow} ${sizeText}${percentText ? ` (${percentText})` : ""}`,
    isBad,
  };
}
