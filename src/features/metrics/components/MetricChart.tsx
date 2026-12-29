import { METRICS } from "@/features/metrics/constants/metrics";
import type { MetricId } from "@/features/metrics/constants/metrics";
import { niceMax } from "@/features/metrics/utils/chartSeries";
import type {
  ChartSeries,
  DayRange,
} from "@/features/metrics/utils/chartSeries";
import {
  formatCount,
  getDelta,
  round1,
} from "@/features/metrics/utils/metricValues";
import type { MetricValue } from "@/features/metrics/utils/metricValues";
import { dateOf, formatMd, weekdayOf } from "@/features/metrics/utils/period";
import { useState } from "react";

const WIDTH = 728;
const HEIGHT = 236;
const LEFT = 50;
const BOTTOM = 26;
const TOP = 22;
const PLOT = HEIGHT - BOTTOM - TOP;

function toMetric(value: number): MetricValue {
  return { value, part: null, whole: null, text: null };
}

function axisText(id: MetricId, value: number) {
  if (id !== "gmv") return formatCount(value);
  if (value >= 1e8) return `${round1(value / 1e8)}억`;
  return value ? `${formatCount(value / 1e4)}만` : "0";
}

function barText(id: MetricId, value: number) {
  return id === "gmv"
    ? `${formatCount(value / 1e4)}만`
    : `${formatCount(value)}${METRICS[id].unit}`;
}

function monthName(day: number) {
  return `${dateOf(day).getUTCMonth() + 1}월`;
}

function linePath(
  values: Array<number | null>,
  x: (index: number) => number,
  y: (value: number) => number
) {
  return values
    .map((value, index) =>
      value == null ? "" : `${x(index).toFixed(1)} ${y(value).toFixed(1)}`
    )
    .filter(Boolean)
    .map((point, index) => `${index ? "L" : "M"}${point}`)
    .join("");
}

/** 막대 = 고른 기간 · 회색 선 = 앞 기간 · 누적은 선 두 개 */
export default function MetricChart(props: {
  id: MetricId;
  series: ChartSeries;
  yesterday: number;
  selectedBar: number | null;
  onSelectBar: (index: number | null) => void;
}) {
  const { id, series, yesterday, selectedBar, onSelectBar } = props;
  const { unit, bars, values, previousBars, previousValues } = series;
  const [hovered, setHovered] = useState<number | null>(null);

  const count =
    unit === "c" || unit === "d"
      ? Math.max(bars.length, previousBars.length)
      : bars.length;
  const top = niceMax(
    Math.max(0, ...values.map(Number), ...previousValues.map(Number))
  );
  const step = (WIDTH - LEFT) / count;
  const barWidth = Math.min(unit === "d" ? 22 : 52, step * 0.6);
  const x = (index: number) => LEFT + step * (index + 0.5);
  const y = (value: number) => TOP + PLOT * (1 - value / top);
  const tickCount = top < 3 ? top : 2;
  const labelEvery =
    count <= 10 ? 1 : count <= 16 ? 2 : count <= 32 ? 5 : count <= 62 ? 7 : 14;
  const hasFewBars = count <= 8;
  // 아직 오지 않은 칸(null)은 늘 뒤에 몰려 있다
  const lastIndex = values.filter((value) => value != null).length - 1;

  const axisLabel = (bar: DayRange) => {
    if (unit === "m") return monthName(bar.from);
    if (unit === "w" && hasFewBars && bar.to > bar.from) {
      const end = formatMd(bar.to);
      const isSameMonth = monthName(bar.from) === monthName(bar.to);
      return `${formatMd(bar.from)} ~ ${isSameMonth ? end.slice(3) : end}`;
    }
    return formatMd(bar.from);
  };

  const rangeName = (bar: DayRange) => {
    if (unit === "m") return monthName(bar.from);
    if (unit === "w") return `${formatMd(bar.from)} ~ ${formatMd(bar.to)}`;
    return `${formatMd(bar.from)}${unit === "d" ? ` ${weekdayOf(bar.from)}` : "까지"}`;
  };

  const tooltip = (() => {
    if (hovered === null) return null;
    const value = values[hovered] ?? null;
    const before = previousValues[hovered] ?? null;
    if (value == null && before == null) return null;
    const height = Math.min(
      value == null ? HEIGHT : y(value),
      before == null ? HEIGHT : y(before)
    );
    const isFinished = value != null && bars[hovered].to <= yesterday;
    const delta =
      isFinished && before != null
        ? getDelta(id, toMetric(value), toMetric(before)).full
        : "";
    return {
      left: Math.max(100, Math.min(WIDTH - 90, x(hovered))),
      top: height - (hasFewBars && unit !== "d" ? 26 : 10),
      value,
      before,
      delta,
    };
  })();

  return (
    <div className="relative mt-1.5 shrink-0">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${METRICS[id].name} 그래프`}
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
                {axisText(id, value)}
              </text>
            </g>
          );
        })}
        <line
          x1={LEFT}
          x2={WIDTH}
          y1={TOP + PLOT}
          y2={TOP + PLOT}
          className="stroke-sz-n-400"
        />
        {Array.from({ length: count }, (_, index) => {
          const bar = bars[index];
          const value = values[index] ?? null;
          const isClickable = value != null && unit !== "c";
          const isPartial =
            bar !== undefined &&
            bar.to > yesterday &&
            bar.from <= yesterday &&
            bar.to > bar.from;
          let fill = "fill-sz-accent-500";
          if (selectedBar !== null && selectedBar !== index) {
            fill = "fill-[#B9C5F2]";
          } else if (selectedBar === index) fill = "fill-sz-accent-600";
          else if (isPartial) fill = "fill-[#8FA3EC]";
          return (
            <g
              key={index}
              data-bar={index}
              className={isClickable ? "group cursor-pointer" : ""}
              onMouseEnter={() => setHovered(index)}
              onClick={() =>
                isClickable && onSelectBar(selectedBar === index ? null : index)
              }
            >
              <rect
                x={LEFT + step * index}
                y={0}
                width={step}
                height={HEIGHT}
                fill="transparent"
              />
              {unit !== "c" && value != null && value > 0 && (
                <rect
                  x={x(index) - barWidth / 2}
                  y={y(value)}
                  width={barWidth}
                  height={TOP + PLOT - y(value)}
                  rx={2}
                  className={fill}
                />
              )}
              {bar && index % labelEvery === 0 && (
                <text
                  x={x(index)}
                  y={TOP + PLOT + 18}
                  textAnchor="middle"
                  className="fill-sz-n-600 text-[11px] tabular-nums"
                >
                  {axisLabel(bar)}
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
            unit !== "c" &&
            previousValues.map(
              (value, index) =>
                value != null && (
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
            (unit === "w" || unit === "m") &&
            values.map((value, index) => {
              if (value == null) return null;
              const before = previousValues[index];
              // 앞 기간 점과 겹치면 막대 안에 적는다
              const isInside =
                before != null &&
                y(before) < y(value) + 6 &&
                y(before) > y(value) - 26 &&
                TOP + PLOT - y(value) > 26;
              return (
                <text
                  key={index}
                  x={x(index)}
                  y={y(value) + (isInside ? 18 : -8)}
                  textAnchor="middle"
                  className={`text-[12px] font-semibold tabular-nums ${
                    isInside
                      ? "fill-white"
                      : "fill-sz-n-900 stroke-white stroke-[4px] [paint-order:stroke]"
                  }`}
                >
                  {barText(id, value)}
                </text>
              );
            })}
          {unit === "c" && lastIndex >= 0 && (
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
                {barText(id, values[lastIndex] ?? 0)}
              </text>
            </>
          )}
        </g>
      </svg>
      {tooltip && hovered !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[6px] bg-sz-n-900 px-[11px] py-[7px] text-[12px] leading-[19px] whitespace-nowrap text-white tabular-nums"
          style={{
            left: `${(tooltip.left / WIDTH) * 100}%`,
            top: `${(tooltip.top / HEIGHT) * 100}%`,
          }}
        >
          {tooltip.value != null && (
            <div className="flex justify-between gap-3.5">
              <span>{rangeName(bars[hovered])}</span>
              <b className="font-semibold">
                {formatCount(tooltip.value)}
                {METRICS[id].unit}
              </b>
            </div>
          )}
          {tooltip.before != null && (
            <div className="flex justify-between gap-3.5 text-[#C7C9D1]">
              <span>{rangeName(previousBars[hovered])}</span>
              <span>
                {formatCount(tooltip.before)}
                {METRICS[id].unit}
              </span>
            </div>
          )}
          {tooltip.delta && <div className="text-right">{tooltip.delta}</div>}
        </div>
      )}
    </div>
  );
}
