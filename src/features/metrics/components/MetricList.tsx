import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import {
  METRICS,
  METRIC_GROUPS,
  METRIC_IDS,
} from "@/features/metrics/constants/metrics";
import type { MetricId } from "@/features/metrics/constants/metrics";
import { formatValue, getDelta } from "@/features/metrics/utils/metricValues";
import type { MetricValues } from "@/features/metrics/utils/metricValues";
import { useRef } from "react";

/** 왼쪽 숫자 18개 — 위 · 아래 화살표로 옮긴다 */
export default function MetricList(props: {
  selected: MetricId;
  values: MetricValues | null;
  previousValues: MetricValues | null;
  hasFailed: boolean;
  onSelect: (id: MetricId) => void;
}) {
  const { selected, values, previousValues, hasFailed, onSelect } = props;
  const listRef = useRef<HTMLDivElement>(null);

  const move = (id: MetricId, step: number) => {
    const next = METRIC_IDS[METRIC_IDS.indexOf(id) + step];
    if (!next) return;
    onSelect(next);
    listRef.current
      ?.querySelector<HTMLElement>(`[data-metric="${next}"]`)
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
          {group.ids.map((id) => {
            const isSelected = id === selected;
            const delta = values
              ? getDelta(id, values[id], previousValues?.[id] ?? null)
              : null;
            return (
              <button
                key={id}
                type="button"
                data-metric={id}
                aria-pressed={isSelected}
                className={`grid h-9 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_80px] items-center px-5 text-left text-[14px] text-sz-n-900 tabular-nums ${FOCUS_RING_INSET} ${
                  isSelected ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
                }`}
                onClick={() => onSelect(id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
                    return;
                  }
                  event.preventDefault();
                  move(id, event.key === "ArrowDown" ? 1 : -1);
                }}
              >
                <span
                  className={
                    isSelected ? "font-semibold text-sz-accent-600" : ""
                  }
                >
                  {METRICS[id].name}
                </span>
                {values ? (
                  <b className="font-semibold">{formatValue(id, values[id])}</b>
                ) : hasFailed ? (
                  <span className="text-sz-n-600">–</span>
                ) : (
                  <span className="h-3.5 w-16 rounded-[4px] bg-sz-n-100" />
                )}
                <small
                  className={`text-right text-[12px] whitespace-nowrap ${
                    delta?.isBad ? "text-sz-danger-text" : "text-sz-n-600"
                  }`}
                >
                  {delta?.short}
                </small>
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
