import { FOCUS_RING } from "@/common/components/Panel/panelStyle";
import {
  ARROW_CLASS,
  PeriodList,
  RangeCalendar,
} from "@/features/metrics/components/PeriodPopovers";
import { PERIOD_UNITS } from "@/features/metrics/utils/period";
import type { Period, PeriodUnit } from "@/features/metrics/utils/period";
import { useEffect, useState } from "react";

/** 제목 줄 — ‹ 기간 이름 › · 견주는 기간 · 주/월/분기/연/직접 선택 */
export default function PeriodBar(props: {
  period: Period;
  note: string;
  yesterday: number;
  /** 서비스를 연 날 */
  firstDay: number;
  /** 단위를 바꾸거나 다른 기간으로 — day가 든 기간을 연다 */
  onChange: (unit: Exclude<PeriodUnit, "c">, day: number) => void;
  onApplyCustom: (from: number, to: number) => void;
}) {
  const { period, note, yesterday, firstDay, onChange, onApplyCustom } = props;
  const { unit } = period;
  const [popover, setPopover] = useState<"list" | "calendar" | null>(null);

  useEffect(() => {
    if (!popover) return;
    const handleDown = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest?.("[data-period-popover]")) setPopover(null);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPopover(null);
    };
    document.addEventListener("mousedown", handleDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [popover]);

  const calendar = popover === "calendar" && (
    <RangeCalendar
      from={period.start}
      to={period.lastDay}
      yesterday={yesterday}
      firstDay={firstDay}
      onCancel={() => setPopover(null)}
      onApply={(from, to) => {
        setPopover(null);
        onApplyCustom(from, to);
      }}
    />
  );

  return (
    <div className="mb-4 flex min-h-9 shrink-0 flex-wrap items-center gap-1.5">
      <h1 className="mr-4 shrink-0 text-[20px] font-semibold tracking-[-0.01em] text-sz-n-900">
        운영 지표
      </h1>
      {unit !== "c" && (
        <button
          type="button"
          aria-label="이전 기간"
          className={ARROW_CLASS}
          disabled={period.start <= firstDay}
          onClick={() => onChange(unit, period.start - 1)}
        >
          ‹
        </button>
      )}
      <div className="relative" data-period-popover>
        <button
          type="button"
          aria-expanded={popover === "list"}
          className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-[18px] font-semibold text-sz-n-900 tabular-nums hover:bg-sz-n-100 ${FOCUS_RING}`}
          onClick={() => {
            const next = unit === "c" ? "calendar" : "list";
            setPopover(popover === next ? null : next);
          }}
        >
          {period.name}
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className="size-3.5 text-sz-n-600"
          >
            <path
              d="M3 4.5l3 3 3-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {popover === "list" && unit !== "c" && (
          <PeriodList
            unit={unit}
            yesterday={yesterday}
            firstDay={firstDay}
            selectedStart={period.start}
            onSelect={(day) => {
              setPopover(null);
              onChange(unit, day);
            }}
          />
        )}
      </div>
      {unit !== "c" && (
        <button
          type="button"
          aria-label="다음 기간"
          className={ARROW_CLASS}
          disabled={period.end >= yesterday}
          onClick={() => onChange(unit, Math.min(period.end + 1, yesterday))}
        >
          ›
        </button>
      )}
      <small className="ml-2 text-[13px] text-sz-n-600 tabular-nums">
        {note}
      </small>
      <div
        role="group"
        aria-label="기간 단위"
        data-period-popover
        className="relative ml-auto flex shrink-0"
      >
        {PERIOD_UNITS.map((option, index) => {
          const isSelected = option.value === unit;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              className={`h-9 min-w-[52px] cursor-pointer border px-3.5 text-[13px] ${FOCUS_RING} ${
                index === 0 ? "rounded-l-[6px]" : "-ml-px"
              } ${index === PERIOD_UNITS.length - 1 ? "rounded-r-[6px]" : ""} ${
                isSelected
                  ? "relative z-[1] border-sz-accent-500 bg-sz-accent-50 font-semibold text-sz-accent-600"
                  : "border-sz-n-300 bg-white text-sz-n-700 hover:bg-sz-n-50"
              }`}
              onClick={() => {
                if (option.value === "c") {
                  setPopover(popover === "calendar" ? null : "calendar");
                  return;
                }
                setPopover(null);
                if (!isSelected) onChange(option.value, period.lastDay);
              }}
            >
              {option.label}
            </button>
          );
        })}
        {calendar}
      </div>
    </div>
  );
}
