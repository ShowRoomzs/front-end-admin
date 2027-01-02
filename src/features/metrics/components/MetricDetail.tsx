import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import MetricChart from "@/features/metrics/components/MetricChart";
import MetricTable from "@/features/metrics/components/MetricTable";
import {
  CHOICE_METRICS,
  TABLE_BY_OPTIONS,
} from "@/features/metrics/constants/metrics";
import {
  useMetricsChart,
  useMetricsTable,
} from "@/features/metrics/hooks/useAdminMetrics";
import type {
  AdminMetrics,
  Metric,
  MetricsPoint,
  MetricsTableBy,
  MetricsUnit,
} from "@/features/metrics/types";
import { getMetricsError } from "@/features/metrics/utils/error";
import {
  compareLabel,
  formatCount,
  formatDelta,
  formatFigure,
  formatNumber,
  formatPart,
  getCompare,
  isBlank,
  renameFee,
} from "@/features/metrics/utils/figures";
import {
  formatMd,
  parseDay,
  toPeriodParams,
  weekdayOf,
} from "@/features/metrics/utils/period";
import type { Period } from "@/features/metrics/utils/period";
import { useEffect, useState } from "react";

/** 고른 막대의 이름 — 아직 다 지나지 않은 막대는 어제까지만 */
function barName(point: MetricsPoint, unit: MetricsUnit, yesterday: number) {
  const from = parseDay(point.from) ?? 0;
  if (unit === "DAY") return `${formatMd(from)} ${weekdayOf(from)}요일`;
  if (unit === "MONTH") return point.label;
  const to = Math.min(parseDay(point.to) ?? 0, yesterday);
  return `${formatMd(from)} ~ ${formatMd(to)}`;
}

/** 오른쪽 — 큰 숫자 · 앞 기간과 비교 · 그래프 · 표. 숫자나 기간이 바뀌면 key로 새로 그린다 */
export default function MetricDetail(props: {
  metric: Metric;
  data: AdminMetrics;
  period: Period;
  yesterday: number;
}) {
  const { metric, data, period, yesterday } = props;
  const { key, current, previous } = metric;
  const compare = getCompare(data);
  const isEmpty = !compare && isBlank(data, "current");

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto px-6 pt-5">
      <h2 className="text-[14px] leading-[22px] font-medium text-sz-n-700">
        {metric.label}
        <span className="ml-2 text-[12px] font-normal text-sz-n-600">
          {renameFee(metric.definition)}
        </span>
      </h2>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-5">
        <strong className="text-[28px] leading-[38px] font-semibold tracking-[-0.01em] text-sz-n-900 tabular-nums">
          {current.value === null || key === "NEW_ONBOARDING" ? (
            formatFigure(metric, current)
          ) : (
            <>
              {formatNumber(metric, current.value)}
              <span className="ml-0.5 text-[16px] font-medium">
                {metric.unit}
              </span>
            </>
          )}
        </strong>
        {!isEmpty && <FigureNotes metric={metric} />}
      </div>
      {isEmpty ? (
        <p className="flex flex-1 items-center justify-center text-[14px] text-sz-n-600">
          아직 결제가 없습니다
        </p>
      ) : (
        <>
          <p className="min-h-5 text-[13px] leading-5 text-sz-n-600 tabular-nums">
            {!compare && "견줄 앞 기간이 없습니다"}
            {compare && previous && previous.value !== null && (
              <>
                {compareLabel(period.unit === "w", compare)}{" "}
                {formatFigure(metric, previous)}
                {previous.denominator !== null &&
                  ` · ${formatPart(metric, previous)}`}
                <em
                  className={`ml-2 not-italic ${metric.deltaKind === "BAD" ? "text-sz-danger-text" : ""}`}
                >
                  {formatDelta(metric, metric.delta, metric.deltaPercent).full}
                </em>
              </>
            )}
          </p>
          <ChartAndTable
            metric={metric}
            period={period}
            compareName={compare?.label ?? null}
            yesterday={yesterday}
          />
        </>
      )}
    </div>
  );
}

/** 큰 숫자 옆 — 비율의 건수 · 예상 수수료 · 브랜드 책임 반품 · 판매 중과 종료 */
function FigureNotes({ metric }: { metric: Metric }) {
  const { detail } = metric.current;
  const notes = [formatPart(metric, metric.current)];
  if (metric.key === "GMV" && detail?.expectedFee != null) {
    notes.push(`예상 수수료 ${formatCount(detail.expectedFee)}원`);
  }
  if (detail?.brandFaultReturns) {
    notes.push(`브랜드 책임 반품 ${formatCount(detail.brandFaultReturns)}건`);
  }
  if (metric.key === "GROUP_BUYS_RUN" && detail) {
    notes.push(
      `판매 중 ${formatCount(detail.selling ?? 0)} · 종료 ${formatCount(detail.ended ?? 0)}`
    );
  }
  return notes.filter(Boolean).map((note) => (
    <p key={note} className="text-[13px] text-sz-n-600 tabular-nums">
      {note}
    </p>
  ));
}

function ChartAndTable(props: {
  metric: Metric;
  period: Period;
  /** 견줄 앞 기간이 없으면 null */
  compareName: string | null;
  yesterday: number;
}) {
  const { metric, period, compareName, yesterday } = props;
  const isCompared = compareName !== null;
  const hasChoice = CHOICE_METRICS.includes(metric.key);
  const [chosenUnit, setChosenUnit] = useState<MetricsUnit | undefined>();
  const [bar, setBar] = useState<MetricsPoint | null>(null);
  const [by, setBy] = useState<MetricsTableBy>("GROUP_BUY");

  useEffect(() => {
    if (!bar) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setBar(null);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [bar]);

  const periodParams = toPeriodParams(period);
  const chartQuery = useMetricsChart(metric.key, {
    ...periodParams,
    unit: chosenUnit,
  });
  const chart = chartQuery.data;
  const unit = chosenUnit ?? chart?.unit;
  const tableQuery = useMetricsTable(metric.key, {
    ...periodParams,
    ...(hasChoice && { by }),
    ...(bar && { unit, bucket: bar.from }),
  });
  const table = tableQuery.data;

  return (
    <>
      {chart && !chartQuery.isError ? (
        <>
          <div className="mt-3 flex h-[30px] shrink-0 items-center gap-4">
            <div role="group" aria-label="막대 단위" className="mr-auto flex">
              {chart.units.map((option, index, units) => (
                <button
                  key={option.unit}
                  type="button"
                  aria-pressed={option.unit === unit}
                  className={`h-7 border border-sz-n-300 px-3 text-[12px] ${FOCUS_RING} ${
                    index === 0 ? "rounded-l-[6px]" : "-ml-px"
                  } ${index === units.length - 1 ? "rounded-r-[6px]" : ""} ${
                    units.length > 1 ? "cursor-pointer" : "cursor-default"
                  } ${
                    option.unit === unit
                      ? "bg-sz-n-100 font-semibold text-sz-n-900"
                      : "bg-white text-sz-n-700 hover:bg-sz-n-50"
                  }`}
                  onClick={() => {
                    setChosenUnit(option.unit);
                    setBar(null);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {unit !== "RECENT_WEEKS" && (
              <>
                <LegendItem
                  className={
                    unit === "CUMULATIVE"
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
                {isCompared && (
                  <LegendItem className="h-0.5 w-4 bg-sz-n-500">
                    {compareName}
                  </LegendItem>
                )}
              </>
            )}
          </div>
          <MetricChart
            metric={metric}
            chart={isCompared ? chart : { ...chart, previousPoints: [] }}
            selected={bar?.from ?? null}
            onSelect={setBar}
          />
        </>
      ) : (
        <QueryState
          className="mt-3 h-[272px]"
          error={chartQuery.error}
          onRetry={() => chartQuery.refetch()}
        />
      )}

      <div className="mt-2.5 flex h-11 shrink-0 items-center gap-4 border-b border-sz-n-200">
        {hasChoice ? (
          TABLE_BY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === by}
              className={`cursor-pointer rounded-[4px] text-[14px] ${FOCUS_RING} ${
                option.value === by
                  ? "font-semibold text-sz-accent-600"
                  : "text-sz-n-600 hover:text-sz-n-900"
              }`}
              onClick={() => setBy(option.value)}
            >
              {option.label}
            </button>
          ))
        ) : (
          <b className="text-[14px] font-semibold text-sz-n-900">
            {table && renameFee(table.title)}
          </b>
        )}
        {bar && unit && (
          <span className="ml-auto flex h-7 items-center gap-1.5 rounded-[6px] bg-sz-accent-50 pr-1 pl-3 text-[13px] font-semibold text-sz-accent-600 tabular-nums">
            {barName(bar, unit, yesterday)}
            <button
              type="button"
              aria-label="기간 전체로"
              className={`size-[22px] cursor-pointer rounded-[4px] text-[12px] ${FOCUS_RING}`}
              onClick={() => setBar(null)}
            >
              ✕
            </button>
          </span>
        )}
      </div>
      <div
        aria-busy={tableQuery.isFetching}
        className={`min-h-[120px] flex-1 pb-3 ${tableQuery.isPlaceholderData ? "opacity-50" : ""}`}
      >
        {table && !tableQuery.isError ? (
          <MetricTable key={by} table={table} isCompared={isCompared} />
        ) : (
          <QueryState
            className="h-[120px]"
            error={tableQuery.error}
            onRetry={() => tableQuery.refetch()}
          />
        )}
      </div>
    </>
  );
}

function QueryState(props: {
  className: string;
  error: Error | null;
  onRetry: () => void;
}) {
  const { className, error, onRetry } = props;
  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center gap-2.5 text-[14px] text-sz-n-600 ${className}`}
    >
      {error ? getMetricsError(error) : "불러오는 중"}
      {error && (
        <button type="button" className={PANEL_BTN} onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}

function LegendItem(props: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-sz-n-700">
      <i className={`rounded-[2px] ${props.className}`} />
      {props.children}
    </span>
  );
}

export function DetailSkeleton(props: { name: string }) {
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
