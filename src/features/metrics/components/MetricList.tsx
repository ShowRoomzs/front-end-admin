import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { METRICS, METRIC_GROUPS } from "@/features/metrics/constants/metrics";
import type { Metric, MetricKey } from "@/features/metrics/types";
import { formatDelta, formatFigure } from "@/features/metrics/utils/figures";
import { useRef } from "react";

/** 왼쪽 숫자 18개 — 위 · 아래 화살표로 옮긴다 */
export default function MetricList(props: {
  selected: MetricKey;
  /** 불러오기 전이면 없다 */
  metrics: Array<Metric> | undefined;
  /** 견줄 앞 기간이 있는지 */
  isCompared: boolean;
  hasFailed: boolean;
  onSelect: (key: MetricKey) => void;
}) {
  const { selected, metrics, isCompared, hasFailed, onSelect } = props;
  const listRef = useRef<HTMLDivElement>(null);

  const move = (key: MetricKey, step: number) => {
    const index = METRICS.findIndex((metric) => metric.key === key);
    const next = METRICS[index + step];
    if (!next) return;
    onSelect(next.key);
    listRef.current
      ?.querySelector<HTMLElement>(`[data-metric="${next.key}"]`)
      ?.focus();
  };

  return (
    <div
      ref={listRef}
      className="min-w-0 overflow-y-auto border-r border-sz-n-200 py-2"
    >
      {METRIC_GROUPS.map((group, index) => (
        <section key={group.label}>
          <h2
            className={`px-5 pb-1 text-[12px] leading-[18px] font-medium text-sz-n-600 ${
              index === 0 ? "pt-1.5" : "pt-3.5"
            }`}
          >
            {group.label}
          </h2>
          {group.metrics.map(({ key, label }) => {
            const isSelected = key === selected;
            const metric = metrics?.find((item) => item.key === key);
            return (
              <button
                key={key}
                type="button"
                data-metric={key}
                aria-pressed={isSelected}
                className={`grid h-9 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_80px] items-center px-5 text-left text-[14px] text-sz-n-900 tabular-nums ${FOCUS_RING_INSET} ${
                  isSelected ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
                }`}
                onClick={() => onSelect(key)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
                    return;
                  }
                  event.preventDefault();
                  move(key, event.key === "ArrowDown" ? 1 : -1);
                }}
              >
                <span
                  className={
                    isSelected ? "font-semibold text-sz-accent-600" : ""
                  }
                >
                  {label}
                </span>
                {metric ? (
                  <b className="font-semibold">
                    {formatFigure(metric, metric.current)}
                  </b>
                ) : hasFailed ? (
                  <span className="text-sz-n-600">–</span>
                ) : (
                  <span className="h-3.5 w-16 rounded-[4px] bg-sz-n-100" />
                )}
                <small
                  className={`text-right text-[12px] whitespace-nowrap ${
                    isCompared && metric?.deltaKind === "BAD"
                      ? "text-sz-danger-text"
                      : "text-sz-n-600"
                  }`}
                >
                  {isCompared &&
                    metric &&
                    formatDelta(metric, metric.delta, metric.deltaPercent)
                      .short}
                </small>
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
