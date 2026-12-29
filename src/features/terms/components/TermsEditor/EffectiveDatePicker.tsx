import {
  FOCUS_RING,
  FOCUS_RING_INSET,
} from "@/common/components/Panel/panelStyle";
import { dotDate } from "@/features/terms/utils/termsDate";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 시안 `.tdb` · `.tcl` — 고지 기간 안의 날짜는 누를 수 없다 */
export default function EffectiveDatePicker(props: {
  value: string;
  minDate: string;
  onChange: (date: string) => void;
}) {
  const { value, minDate, onChange } = props;
  /** 펼친 달(`YYYY-MM`). 닫혀 있으면 `null` */
  const [month, setMonth] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const isOpen = month !== null;

  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMonth(null);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMonth(null);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={value ? `시행일 ${dotDate(value)}` : "시행일 고르기"}
        onClick={() => setMonth(isOpen ? null : (value || minDate).slice(0, 7))}
        className={cn(
          "h-9 w-full cursor-pointer rounded-[6px] border border-sz-n-300 bg-white px-3 text-left text-[14px] tabular-nums hover:bg-sz-n-50",
          FOCUS_RING,
          value ? "text-sz-n-900" : "text-sz-n-500"
        )}
      >
        {value ? dotDate(value) : `${dotDate(minDate)}부터 고를 수 있습니다`}
      </button>
      {month && (
        <Calendar
          month={month}
          value={value}
          minDate={minDate}
          onMonthChange={setMonth}
          onPick={(date) => {
            onChange(date);
            setMonth(null);
          }}
        />
      )}
    </div>
  );
}

function Calendar(props: {
  month: string;
  value: string;
  minDate: string;
  onMonthChange: (month: string) => void;
  onPick: (date: string) => void;
}) {
  const { month, value, minDate, onMonthChange, onPick } = props;
  const [year, monthNumber] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const move = (step: number) =>
    onMonthChange(
      new Date(Date.UTC(year, monthNumber - 1 + step, 1))
        .toISOString()
        .slice(0, 7)
    );
  const arrow = (step: number, label: string, text: string) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => move(step)}
      className={`size-7 cursor-pointer rounded-[6px] border border-sz-n-300 bg-white hover:bg-sz-n-50 ${FOCUS_RING}`}
    >
      {text}
    </button>
  );

  return (
    <div className="absolute inset-x-0 top-10 z-10 rounded-[10px] border border-sz-n-300 bg-white px-4 pb-3.5 pt-3 shadow-[0_8px_24px_rgba(20,22,30,0.12)]">
      <div className="mb-2 flex items-center justify-between text-[14px] font-semibold text-sz-n-900">
        {arrow(-1, "이전 달", "‹")}
        {year}년 {monthNumber}월{arrow(1, "다음 달", "›")}
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            className="text-[12px] leading-[26px] text-sz-n-600"
          >
            {weekday}
          </span>
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const date = `${month}-${String(index + 1).padStart(2, "0")}`;
          return (
            <button
              key={date}
              type="button"
              aria-label={dotDate(date)}
              aria-pressed={date === value}
              disabled={date < minDate}
              style={index === 0 ? { gridColumnStart: firstWeekday + 1 } : {}}
              onClick={() => onPick(date)}
              className={cn(
                "h-8 cursor-pointer rounded-[6px] text-[13px] tabular-nums disabled:cursor-default disabled:text-sz-n-300",
                FOCUS_RING_INSET,
                date === value
                  ? "bg-sz-accent-500 text-white"
                  : "text-sz-n-900 enabled:hover:bg-sz-accent-50"
              )}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
