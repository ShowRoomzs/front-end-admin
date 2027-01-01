import type {
  Metric,
  MetricFigure,
  MetricsChart,
  MetricsPoint,
} from "@/features/metrics/types";
import {
  comparePoint,
  formatCount,
  formatFigure,
  round1,
} from "@/features/metrics/utils/figures";
import { parseDay, weekdayOf } from "@/features/metrics/utils/period";
import { useState } from "react";

const WIDTH = 728;
const HEIGHT = 236;
const LEFT = 50;
const TOP = 22;

/** 눈금 맨 위 값 — 위로 둥근 수 */
function niceMax(max: number) {
  if (max <= 0) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find(
    (item) => item * power >= max - 1e-9
  );
  return Math.max(2, (step ?? 10) * power);
}

function axisText({ valueType }: Metric, value: number) {
  if (valueType === "AMOUNT") {
    if (value >= 1e8) return `${round1(value / 1e8)}억`;
    return value ? `${formatCount(value / 1e4)}만` : "0";
  }
  const text = value % 1 ? value.toFixed(1) : formatCount(value);
  return valueType === "RATE" ? `${text}%` : text;
}

function barText(metric: Metric, figure: MetricFigure) {
  return metric.valueType === "AMOUNT" && figure.value !== null
    ? `${formatCount(figure.value / 1e4)}만`
    : formatFigure(metric, figure);
}

function linePath(
  values: Array<number | null>,
  x: (index: number) => number,
  y: (value: number) => number
) {
  return values
    .map((value, index) =>
      value === null ? "" : `${x(index).toFixed(1)} ${y(value).toFixed(1)}`
    )
    .filter(Boolean)
    .map((point, index) => `${index ? "L" : "M"}${point}`)
    .join("");
}

const firstDate = (point: MetricsPoint) =>
  point.from.slice(5).replace("-", ".");

/** 막대 = 고른 기간 · 회색 선 = 앞 기간 · 누적은 선 두 개 */
export default function MetricChart(props: {
  metric: Metric;
  chart: MetricsChart;
  /** 고른 막대의 첫날 */
  selected: string | null;
  onSelect: (point: MetricsPoint | null) => void;
}) {
  const { metric, chart, selected, onSelect } = props;
  const { unit, points, previousPoints } = chart;
  const [hovered, setHovered] = useState<number | null>(null);

  const isRate = metric.valueType === "RATE";
  const isLine = unit === "CUMULATIVE";
  const isDaily = unit === "DAY" || isLine;
  const bottom = isRate && !isDaily ? 42 : 26;
  const plot = HEIGHT - bottom - TOP;
  const valueOf = (point: MetricsPoint | null) => point?.figure?.value ?? null;
  const values = points.map(valueOf);
  const previousValues = previousPoints.map(valueOf);

  const count = isDaily
    ? Math.max(points.length, previousPoints.length)
    : points.length;
  const max = Math.max(0, ...values.map(Number), ...previousValues.map(Number));
  const top = isRate && max > 60 ? 100 : niceMax(max);
  const step = (WIDTH - LEFT) / count;
  const barWidth = Math.min(unit === "DAY" ? 22 : 52, step * 0.6);
  const x = (index: number) => LEFT + step * (index + 0.5);
  const y = (value: number) => TOP + plot * (1 - value / top);
  const isWhole = metric.valueType === "COUNT" || metric.valueType === "AMOUNT";
  const tickCount = top < 3 && isWhole ? top : 2;
  const labelEvery =
    count <= 10 ? 1 : count <= 16 ? 2 : count <= 32 ? 5 : count <= 62 ? 7 : 14;
  const hasFewBars = count <= 8;
  const lastIndex = values.reduce<number>(
    (last, value, index) => (value === null ? last : index),
    -1
  );

  const pointName = (point: MetricsPoint) => {
    if (unit === "DAY") {
      const weekday = weekdayOf(parseDay(point.from) ?? 0);
      return `${firstDate(point)} ${weekday}`;
    }
    if (isLine) return `${firstDate(point)}까지`;
    return point.label;
  };
  const figureText = (figure: MetricFigure) =>
    `${formatFigure(metric, figure)}${
      isRate && figure.denominator
        ? ` · ${formatCount(figure.numerator ?? 0)}/${formatCount(figure.denominator)}`
        : ""
    }`;

  const tooltip = (() => {
    if (hovered === null) return null;
    const point = points[hovered]?.figure ? points[hovered] : null;
    const before =
      valueOf(previousPoints[hovered] ?? null) === null
        ? null
        : previousPoints[hovered];
    if (!point && !before) return null;
    const height = Math.min(
      ...[valueOf(point), valueOf(before)].map((value) =>
        value === null ? HEIGHT : y(value)
      )
    );
    return {
      left: Math.max(100, Math.min(WIDTH - 90, x(hovered))),
      top: height - (hasFewBars && unit !== "DAY" ? 26 : 10),
      point,
      before,
      delta:
        point?.figure && before?.figure && !point.partial
          ? comparePoint(metric, point.figure, before.figure)
          : "",
    };
  })();

  const barClass = (point: MetricsPoint) => {
    if (selected === point.from) return "fill-sz-accent-600";
    if (selected !== null) return "fill-[#B9C5F2] group-hover:fill-[#8FA3EC]";
    if (!point.inPeriod) return "fill-[#B9C5F2] group-hover:fill-sz-accent-600";
    return `${point.partial && unit !== "RECENT_WEEKS" ? "fill-[#8FA3EC]" : "fill-sz-accent-500"} group-hover:fill-sz-accent-600`;
  };

  return (
    <div className="relative mt-1.5 shrink-0">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${metric.label} 그래프`}
        className="block h-auto w-full overflow-visible"
        onMouseLeave={() => setHovered(null)}
      >
        {Array.from({ length: tickCount }, (_, index) => {
          const value = (top * (index + 1)) / tickCount;
          return (
            <g key={value}>
              <line
                x1={LEFT}
                x2={WIDTH}
                y1={y(value)}
                y2={y(value)}
                className="stroke-sz-n-200"
              />
              <text
                x={LEFT - 8}
                y={y(value) + 4}
                textAnchor="end"
                className="fill-sz-n-600 text-[11px] tabular-nums"
              >
                {axisText(metric, value)}
              </text>
            </g>
          );
        })}
        <line
          x1={LEFT}
          x2={WIDTH}
          y1={TOP + plot}
          y2={TOP + plot}
          className="stroke-sz-n-400"
        />
        {Array.from({ length: count }, (_, index) => {
          const point = points[index];
          const value = values[index] ?? null;
          const isClickable = Boolean(point?.figure) && !isLine;
          return (
            <g
              key={index}
              data-bar={index}
              className={isClickable ? "group cursor-pointer" : ""}
              onMouseEnter={() => setHovered(index)}
              onClick={() =>
                isClickable && onSelect(selected === point.from ? null : point)
              }
            >
              <rect
                x={LEFT + step * index}
                y={0}
                width={step}
                height={HEIGHT}
                fill="transparent"
              />
              {!isLine && value !== null && value > 0 && (
                <rect
                  x={x(index) - barWidth / 2}
                  y={y(value)}
                  width={barWidth}
                  height={TOP + plot - y(value)}
                  rx={2}
                  className={barClass(point)}
                />
              )}
              {point && index % labelEvery === 0 && (
                <text
                  x={x(index)}
                  y={TOP + plot + 18}
                  textAnchor="middle"
                  className="fill-sz-n-600 text-[11px] tabular-nums"
                >
                  {hasFewBars || unit === "MONTH"
                    ? point.label
                    : firstDate(point)}
                </text>
              )}
              {isRate && hasFewBars && Boolean(point?.figure?.denominator) && (
                <text
                  x={x(index)}
                  y={TOP + plot + 34}
                  textAnchor="middle"
                  className="fill-sz-n-600 text-[11px] tabular-nums"
                >
                  {formatCount(point.figure?.numerator ?? 0)}/
                  {formatCount(point.figure?.denominator ?? 0)}
                </text>
              )}
            </g>
          );
        })}
        <g className="pointer-events-none">
          <path
            d={linePath(previousValues, x, y)}
            className="fill-none stroke-sz-n-500 stroke-[1.5]"
            strokeLinejoin="round"
          />
          {count <= 14 &&
            !isLine &&
            previousValues.map(
              (value, index) =>
                value !== null && (
                  <circle
                    key={index}
                    cx={x(index)}
                    cy={y(value)}
                    r={3}
                    className="fill-white stroke-sz-n-500 stroke-[1.5]"
                  />
                )
            )}
          {hasFewBars &&
            !isDaily &&
            points.map((point, index) => {
              const value = values[index];
              if (!point.figure || value === null) return null;
              const before = previousValues[index] ?? null;
              // 앞 기간 점과 겹치면 막대 안에 적는다
              const isInside =
                before !== null &&
                y(before) < y(value) + 6 &&
                y(before) > y(value) - 26 &&
                TOP + plot - y(value) > 26;
              let tone =
                "fill-sz-n-900 stroke-white stroke-[4px] [paint-order:stroke]";
              if (isInside)
                tone = point.partial ? "fill-sz-n-900" : "fill-white";
              return (
                <text
                  key={index}
                  x={x(index)}
                  y={y(value) + (isInside ? 18 : -8)}
                  textAnchor="middle"
                  className={`text-[12px] font-semibold tabular-nums ${tone}`}
                >
                  {barText(metric, point.figure)}
                </text>
              );
            })}
          {isLine && points[lastIndex]?.figure && (
            <>
              <path
                d={linePath(values, x, y)}
                className="fill-none stroke-sz-accent-500 stroke-[2.5]"
                strokeLinejoin="round"
              />
              <circle
                cx={x(lastIndex)}
                cy={y(values[lastIndex] ?? 0)}
                r={4.5}
                className="fill-sz-accent-500 stroke-white stroke-2"
              />
              <text
                x={Math.min(x(lastIndex), WIDTH - 30)}
                y={y(values[lastIndex] ?? 0) - 12}
                textAnchor="middle"
                className="fill-sz-n-900 stroke-white stroke-[4px] text-[12px] font-semibold tabular-nums [paint-order:stroke]"
              >
                {barText(metric, points[lastIndex].figure)}
              </text>
            </>
          )}
        </g>
      </svg>
      {tooltip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[6px] bg-sz-n-900 px-[11px] py-[7px] text-[12px] leading-[19px] whitespace-nowrap text-white tabular-nums"
          style={{
            left: `${(tooltip.left / WIDTH) * 100}%`,
            top: `${(tooltip.top / HEIGHT) * 100}%`,
          }}
        >
          {tooltip.point?.figure && (
            <div className="flex justify-between gap-3.5">
              <span>{pointName(tooltip.point)}</span>
              <b className="font-semibold">
                {figureText(tooltip.point.figure)}
              </b>
            </div>
          )}
          {tooltip.before?.figure && (
            <div className="flex justify-between gap-3.5 text-[#C7C9D1]">
              <span>{pointName(tooltip.before)}</span>
              <span>{figureText(tooltip.before.figure)}</span>
            </div>
          )}
          {tooltip.delta && (
            <div className="text-right font-semibold">{tooltip.delta}</div>
          )}
        </div>
      )}
    </div>
  );
}
