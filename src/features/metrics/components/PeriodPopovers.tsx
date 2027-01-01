import {
  FOCUS_RING,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import {
  MAX_CUSTOM_DAYS,
  WEEKDAYS,
  dateOf,
  dayOf,
  formatMd,
  formatYmd,
  listPeriods,
} from "@/features/metrics/utils/period";
import type { PeriodUnit } from "@/features/metrics/utils/period";
import { useState } from "react";

const POPOVER_CLASS =
  "absolute top-[42px] z-20 rounded-[10px] border border-sz-n-300 bg-white shadow-[0_8px_24px_rgba(20,22,30,0.12)]";

export const ARROW_CLASS = `size-8 shrink-0 cursor-pointer rounded-[6px] border border-sz-n-300 bg-white pb-0.5 text-[17px] leading-none text-sz-n-900 hover:bg-sz-n-50 disabled:cursor-default disabled:bg-white disabled:text-sz-n-300 ${FOCUS_RING}`;

/** 기간 이름을 누르면 — 최근 기간부터 */
export function PeriodList(props: {
  unit: Exclude<PeriodUnit, "c">;
  yesterday: number;
  firstDay: number;
  selectedStart: number;
  onSelect: (day: number) => void;
}) {
  const { unit, yesterday, firstDay, selectedStart, onSelect } = props;

  return (
    <div
      role="listbox"
      aria-label="기간"
      className={`${POPOVER_CLASS} left-0 max-h-[330px] w-[220px] overflow-y-auto p-1.5`}
    >
      {listPeriods(unit, yesterday, firstDay).map((period) => {
        const isSelected = period.start === selectedStart;
        return (
          <button
            key={period.start}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`flex h-9 w-full cursor-pointer items-center rounded-[6px] px-2.5 text-[14px] tabular-nums ${FOCUS_RING} ${
              isSelected
                ? "bg-sz-accent-50 font-semibold text-sz-accent-600"
                : "text-sz-n-900 hover:bg-sz-n-50"
            }`}
            onClick={() => onSelect(period.lastDay)}
          >
            {period.name}
            {period.lastDay < period.end && (
              <small className="ml-auto text-[12px] font-normal">
                {dateOf(yesterday).getUTCDate()}일까지
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MonthGrid(props: {
  year: number;
  month: number;
  range: [number, number | null];
  firstDay: number;
  yesterday: number;
  onPick: (day: number) => void;
}) {
  const { year, month, range, firstDay, yesterday, onPick } = props;
  const start = dayOf(year, month, 1);
  const end = dayOf(year, month + 1, 0);
  const days = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const [from, to] = range;

  return (
    <div>
      <h5 className="mb-2 text-center text-[14px] leading-[22px] font-semibold text-sz-n-900">
        {year}년 {month + 1}월
      </h5>
      <div className="grid grid-cols-7">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            className="text-center text-[12px] leading-[26px] text-sz-n-600"
          >
            {weekday}
          </span>
        ))}
        {days.map((day, index) => {
          const isEdge = day === from || day === to;
          const isInside = to !== null && day > from && day < to;
          return (
            <button
              key={day}
              type="button"
              aria-label={formatYmd(day)}
              aria-pressed={isEdge || isInside}
              disabled={day > yesterday || day < firstDay}
              style={
                index === 0
                  ? { gridColumnStart: dateOf(day).getUTCDay() + 1 }
                  : undefined
              }
              className={`h-8 cursor-pointer text-[13px] tabular-nums disabled:cursor-default disabled:bg-transparent disabled:text-sz-n-300 ${FOCUS_RING} ${
                isEdge
                  ? "rounded-[6px] bg-sz-accent-500 text-white"
                  : isInside
                    ? "bg-sz-accent-50 text-sz-n-900"
                    : "text-sz-n-900 enabled:hover:rounded-[6px] enabled:hover:bg-sz-n-100"
              }`}
              onClick={() => onPick(day)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** [직접 선택] — 두 달 달력. 처음 누른 날부터 다음에 누른 날까지, 최대 1년 */
export function RangeCalendar(props: {
  from: number;
  to: number;
  yesterday: number;
  firstDay: number;
  onCancel: () => void;
  onApply: (from: number, to: number) => void;
}) {
  const { from, to, yesterday, firstDay, onCancel, onApply } = props;
  const [range, setRange] = useState<[number, number | null]>([from, to]);
  /** 오른쪽 달 — 1970년 1월부터 센 개월 수 */
  const [rightMonth, setRightMonth] = useState(() => monthIndexOf(to));
  const length = range[1] === null ? 0 : range[1] - range[0] + 1;
  const isTooLong = length > MAX_CUSTOM_DAYS;

  const pick = (day: number) =>
    setRange(
      range[1] !== null || day < range[0] ? [day, null] : [range[0], day]
    );

  return (
    <div
      role="dialog"
      aria-label="기간 직접 선택"
      className={`${POPOVER_CLASS} right-0 w-[560px] px-5 py-4`}
    >
      <div className="flex gap-1.5">
        {[7, 30, 90].map((days) => (
          <button
            key={days}
            type="button"
            className={`h-8 cursor-pointer rounded-[6px] border border-sz-n-300 bg-white px-3 text-[13px] text-sz-n-900 hover:bg-sz-n-50 ${FOCUS_RING}`}
            onClick={() => {
              setRange([yesterday - days + 1, yesterday]);
              setRightMonth(monthIndexOf(yesterday));
            }}
          >
            최근 {days}일
          </button>
        ))}
        <button
          type="button"
          aria-label="이전 달"
          className={`${ARROW_CLASS} ml-auto`}
          disabled={rightMonth - 1 <= monthIndexOf(firstDay)}
          onClick={() => setRightMonth(rightMonth - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="다음 달"
          className={ARROW_CLASS}
          disabled={rightMonth >= monthIndexOf(yesterday)}
          onClick={() => setRightMonth(rightMonth + 1)}
        >
          ›
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-7">
        {[rightMonth - 1, rightMonth].map((monthIndex) => (
          <MonthGrid
            key={monthIndex}
            year={1970 + Math.floor(monthIndex / 12)}
            month={monthIndex % 12}
            range={range}
            firstDay={firstDay}
            yesterday={yesterday}
            onPick={pick}
          />
        ))}
      </div>
      <div className="mt-3.5 flex items-center gap-2 border-t border-sz-n-200 pt-3.5">
        <span className="mr-auto text-[13px] text-sz-n-900 tabular-nums">
          {range[1] === null
            ? `${formatYmd(range[0])} ~ 종료일을 고르세요`
            : `${formatYmd(range[0])} ~ ${formatMd(range[1])} · ${length}일`}
          {isTooLong && (
            <em className="ml-2 text-sz-danger-text not-italic">최대 1년</em>
          )}
        </span>
        <button type="button" className={PANEL_BTN} onClick={onCancel}>
          취소
        </button>
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={range[1] === null || isTooLong}
          onClick={() => range[1] !== null && onApply(range[0], range[1])}
        >
          적용
        </button>
      </div>
    </div>
  );
}

function monthIndexOf(day: number) {
  const date = dateOf(day);
  return (date.getUTCFullYear() - 1970) * 12 + date.getUTCMonth();
}
