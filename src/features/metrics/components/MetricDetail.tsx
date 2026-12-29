import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import MetricChart from "@/features/metrics/components/MetricChart";
import MetricTable from "@/features/metrics/components/MetricTable";
import {
  BREAKDOWNS,
  METRICS,
  getTableNote,
} from "@/features/metrics/constants/metrics";
import type { MetricId } from "@/features/metrics/constants/metrics";
import { useMetricsBreakdown } from "@/features/metrics/hooks/useAdminMetrics";
import { customRange } from "@/features/metrics/hooks/useMetricsPeriodData";
import type { useMetricsPeriodData } from "@/features/metrics/hooks/useMetricsPeriodData";
import {
  BAR_UNIT_LABEL,
  buildSeries,
  getBarUnits,
  readPoints,
} from "@/features/metrics/utils/chartSeries";
import type { BarUnit, DayRange } from "@/features/metrics/utils/chartSeries";
import {
  findRow,
  formatCount,
  formatNumberOnly,
  formatPart,
  formatValue,
  getDelta,
} from "@/features/metrics/utils/metricValues";
import {
  dateOf,
  formatMd,
  previousLabel,
  weekdayOf,
} from "@/features/metrics/utils/period";
import type { Period, PreviousPeriod } from "@/features/metrics/utils/period";
import { useEffect, useState } from "react";

function barName(unit: BarUnit, bar: DayRange) {
  if (unit === "d") return `${formatMd(bar.from)} ${weekdayOf(bar.from)}요일`;
  if (unit === "m") return `${dateOf(bar.from).getUTCMonth() + 1}월`;
  return `${formatMd(bar.from)} ~ ${formatMd(bar.to)}`;
}

/** 오른쪽 — 큰 숫자 · 앞 기간과 비교 · 그래프 · 표. 숫자나 기간이 바뀌면 key로 새로 그린다 */
export default function MetricDetail(props: {
  id: MetricId;
  period: Period;
  previous: PreviousPeriod;
  yesterday: number;
  result: ReturnType<typeof useMetricsPeriodData>;
}) {
  const { id, period, previous, yesterday, result } = props;
  const { values, previousValues, previousSource, isFirstPeriod } = result;
  const metric = METRICS[id];
  const data = result.current.data;
  const [chosenUnit, setChosenUnit] = useState<BarUnit | null>(null);
  const [selectedBar, setSelectedBar] = useState<number | null>(null);

  useEffect(() => {
    if (selectedBar === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedBar(null);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [selectedBar]);

  const points = data ? readPoints(data, id, "current") : null;
  const units = getBarUnits(id, period, points);
  const unit =
    chosenUnit && units.includes(chosenUnit) ? chosenUnit : (units[0] ?? null);
  const series =
    points && unit
      ? buildSeries({
          unit,
          period,
          previous: isFirstPeriod ? null : previous,
          current: points,
          before: previousSource.data
            ? readPoints(previousSource.data, id, previousSource.side)
            : null,
        })
      : null;

  const source = BREAKDOWNS[id] ?? null;
  const bar =
    series && selectedBar !== null ? (series.bars[selectedBar] ?? null) : null;
  const barRange = bar && {
    from: bar.from,
    to: Math.min(bar.to, period.lastDay),
  };
  const barBreakdown = useMetricsBreakdown(
    barRange ? customRange(barRange.from, barRange.to) : null,
    source?.tab ?? null
  );

  if (!data || !values) return <DetailSkeleton name={metric.name} />;

  const value = values[id];
  const before = previousValues?.[id] ?? null;
  const delta = getDelta(id, value, before);
  const serverRow = metric.serverKey ? findRow(data, metric.serverKey) : null;
  const rule = metric.usesServerRule
    ? (serverRow?.note ?? metric.rule)
    : metric.rule;
  const fee = id === "gmv" ? findRow(data, "FEE_REVENUE")?.current : null;
  const brandFault =
    id === "clm"
      ? findRow(data, "BRAND_FAULT_RETURN_RATE")?.currentCount?.split("/")[0]
      : null;
  const breakdown = source
    ? barRange
      ? (barBreakdown.data ?? null)
      : data[source.tab].breakdown
    : null;
  const beforePart = before ? formatPart(id, before) : "";

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto px-6 pt-5">
      <h2 className="text-[14px] leading-[22px] font-medium text-sz-n-700">
        {metric.name}
        <span className="ml-2 text-[12px] font-normal text-sz-n-600">
          {rule}
        </span>
      </h2>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-5">
        <strong className="text-[28px] leading-[38px] font-semibold tracking-[-0.01em] text-sz-n-900 tabular-nums">
          {value.value == null || id === "new" ? (
            formatValue(id, value)
          ) : (
            <>
              {formatNumberOnly(id, value.value)}
              <span className="ml-0.5 text-[16px] font-medium">
                {metric.unit}
              </span>
            </>
          )}
        </strong>
        <p className="text-[13px] text-sz-n-600 tabular-nums">
          {formatPart(id, value)}
          {fee != null && `예상 수수료 ${formatCount(fee)}원`}
          {id === "join" && value.text}
        </p>
        {brandFault && Number(brandFault.replaceAll(",", "")) > 0 && (
          <p className="text-[13px] text-sz-n-600 tabular-nums">
            브랜드 책임 반품 {brandFault.trim()}건
          </p>
        )}
      </div>
      <p className="min-h-5 text-[13px] leading-5 text-sz-n-600 tabular-nums">
        <CompareLine result={result}>
          {before && before.value != null && (
            <>
              {previousLabel(period.unit, previous)} {formatValue(id, before)}
              {beforePart && ` · ${beforePart}`}
              {delta.full && (
                <em
                  className={`ml-2 not-italic ${delta.isBad ? "text-sz-danger-text" : ""}`}
                >
                  {delta.full}
                </em>
              )}
            </>
          )}
        </CompareLine>
      </p>

      {series && unit ? (
        <>
          <div className="mt-3 flex h-[30px] shrink-0 items-center gap-4">
            <div role="group" aria-label="막대 단위" className="mr-auto flex">
              {units.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === unit}
                  className={`h-7 border border-sz-n-300 px-3 text-[12px] ${FOCUS_RING} ${
                    index === 0 ? "rounded-l-[6px]" : "-ml-px"
                  } ${index === units.length - 1 ? "rounded-r-[6px]" : ""} ${
                    units.length > 1 ? "cursor-pointer" : "cursor-default"
                  } ${
                    option === unit
                      ? "bg-sz-n-100 font-semibold text-sz-n-900"
                      : "bg-white text-sz-n-700 hover:bg-sz-n-50"
                  }`}
                  onClick={() => {
                    setChosenUnit(option);
                    setSelectedBar(null);
                  }}
                >
                  {BAR_UNIT_LABEL[option]}
                </button>
              ))}
            </div>
            <LegendItem
              className={
                unit === "c"
                  ? "h-[2.5px] w-4 bg-sz-accent-500"
                  : "size-2.5 bg-sz-accent-500"
              }
            >
              {period.unit === "c"
                ? "고른 기간"
                : period.unit === "w"
                  ? "이 주"
                  : period.name.replace(/^\d+년 /, "")}
            </LegendItem>
            {series.previousBars.length > 0 && (
              <LegendItem className="h-0.5 w-4 bg-sz-n-500">
                {previous.name}
              </LegendItem>
            )}
          </div>
          <MetricChart
            id={id}
            series={series}
            yesterday={yesterday}
            selectedBar={selectedBar}
            onSelectBar={source ? setSelectedBar : () => undefined}
          />
        </>
      ) : (
        <Pending className="mt-3 h-[272px]">
          이 숫자의 그래프는 준비 중입니다
        </Pending>
      )}

      <div className="mt-2.5 flex h-11 shrink-0 items-center gap-3 border-b border-sz-n-200">
        <b className="text-[14px] font-semibold text-sz-n-900">
          {source?.title ?? "나눠 보기"}
        </b>
        <span className="text-[12px] text-sz-n-600">
          {source && getTableNote(source, breakdown)}
        </span>
        {bar && barRange && unit && (
          <span className="ml-auto flex h-7 items-center gap-1.5 rounded-[6px] bg-sz-accent-50 pr-1 pl-3 text-[13px] font-semibold text-sz-accent-600 tabular-nums">
            {barName(unit, unit === "m" ? bar : barRange)}
            <button
              type="button"
              aria-label="기간 전체로"
              className={`size-[22px] cursor-pointer rounded-[4px] text-[12px] ${FOCUS_RING}`}
              onClick={() => setSelectedBar(null)}
            >
              ✕
            </button>
          </span>
        )}
      </div>
      <div className="min-h-[120px] flex-1 pb-3">
        {!source && (
          <Pending className="h-[120px]">이 숫자의 표는 준비 중입니다</Pending>
        )}
        {source && breakdown && (
          <MetricTable source={source} breakdown={breakdown} />
        )}
        {source && !breakdown && barBreakdown.isError && (
          <div className="flex h-[120px] flex-col items-center justify-center gap-2.5 text-[14px] text-sz-n-600">
            불러오지 못했습니다
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => barBreakdown.refetch()}
            >
              다시 시도
            </button>
          </div>
        )}
        {source && !breakdown && !barBreakdown.isError && (
          <Pending className="h-[120px]">불러오는 중</Pending>
        )}
      </div>
    </div>
  );
}

function CompareLine(props: {
  result: ReturnType<typeof useMetricsPeriodData>;
  children: React.ReactNode;
}) {
  const { result, children } = props;
  if (result.isFirstPeriod) return "견줄 앞 기간이 없습니다";
  if (result.before.isError) {
    return (
      <>
        앞 기간을 불러오지 못했습니다
        <button
          type="button"
          className={`ml-2 cursor-pointer text-sz-accent-600 hover:underline ${FOCUS_RING}`}
          onClick={() => result.before.refetch()}
        >
          다시 시도
        </button>
      </>
    );
  }
  if (result.isPreviousPending) return "앞 기간을 불러오는 중";
  return children;
}

function LegendItem(props: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-sz-n-700">
      <i className={`rounded-[2px] ${props.className}`} />
      {props.children}
    </span>
  );
}

function Pending(props: { className: string; children: React.ReactNode }) {
  return (
    <p
      className={`flex shrink-0 items-center justify-center text-[14px] text-sz-n-600 ${props.className}`}
    >
      {props.children}
    </p>
  );
}

function DetailSkeleton(props: { name: string }) {
  return (
    <div aria-busy="true" className="px-6 pt-5">
      <h2 className="text-[14px] leading-[22px] font-medium text-sz-n-700">
        {props.name}
      </h2>
      <div className="mt-2 h-7 w-52 rounded-[6px] bg-sz-n-100" />
      <p className="mt-3 text-[13px] text-sz-n-600">
        숫자를 세는 중입니다. 기간이 길면 오래 걸릴 수 있습니다.
      </p>
      <div className="mt-6 h-[210px] rounded-[6px] bg-sz-n-50" />
    </div>
  );
}
