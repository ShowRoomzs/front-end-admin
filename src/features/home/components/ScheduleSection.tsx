import { useBusinessHolidays } from "@/common/hooks/useDue";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { HOME_CARD, HOME_FOCUS } from "@/features/home/constants/labels";
import { useGetHomeSchedule } from "@/features/home/hooks/useAdminHome";
import type { AdminHomeScheduleItem } from "@/features/home/types";
import { dayTitle, serverClock } from "@/features/home/utils/format";
import {
  byDate,
  dateKey,
  dotOf,
  dotsOf,
  FAILED_DOT,
  groupOf,
  isFailed,
  monthGrid,
  relativeDay,
  SCHEDULE_GROUPS,
  scheduleDetail,
  scheduleTitle,
} from "@/features/home/utils/schedule";
import { schedulePath } from "@/features/home/utils/target";
import { cn } from "@/lib/utils";
import type { Dayjs } from "dayjs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

/** 이만큼부터는 목록이 스크롤되어 날짜 줄에 종류별 건수를 적는다 */
const COUNT_LINE_FROM = 7;

function ScheduleRow(props: { item: AdminHomeScheduleItem }) {
  const { item } = props;
  const group = groupOf(item);
  const title = scheduleTitle(item);
  const detail = scheduleDetail(item);
  return (
    <Link
      to={schedulePath(item)}
      className={cn(
        "group mx-5 grid h-[47px] grid-cols-[42px_52px_minmax(0,1.15fr)_minmax(0,1fr)_auto] items-center gap-2.5 border-t border-sz-n-200 text-[13px] xl:grid-cols-[42px_52px_minmax(0,1.15fr)_minmax(0,1fr)_122px]",
        HOME_FOCUS
      )}
    >
      <time className="tabular-nums text-sz-n-700">
        {serverClock(item.time)}
      </time>
      <span className="flex items-center gap-1.5 text-[12px] text-sz-n-700">
        <i className={cn("size-1.5 rounded-full", dotOf(item))} />
        {SCHEDULE_GROUPS.find((g) => g.value === group)?.label}
      </span>
      <span
        className="truncate font-semibold text-sz-n-900 group-hover:text-sz-accent-600"
        title={title}
      >
        {title}
      </span>
      <span className="truncate text-[12px] text-sz-n-600" title={detail}>
        {detail}
      </span>
      <span
        className={cn(
          "text-right text-[12px] whitespace-nowrap",
          isFailed(item)
            ? "font-semibold text-sz-danger-text"
            : item.result === "ACTION_REQUIRED"
              ? "font-semibold text-sz-warning-text"
              : "text-sz-n-600"
        )}
      >
        {item.resultLabel}
      </span>
    </Link>
  );
}

/** 고른 날의 목록(시안 `.dl2`) */
function DayList(props: {
  date: Dayjs;
  today: Dayjs;
  items: Array<AdminHomeScheduleItem>;
  emptyText: string;
}) {
  const { date, today, items, emptyText } = props;
  const failedCount = items.filter(isFailed).length;
  return (
    <>
      <div className="flex h-[46px] shrink-0 items-baseline gap-2 px-5 pt-[15px] text-[12px] text-sz-n-600">
        <h3 className="text-[14px] font-semibold text-sz-n-900">
          {dayTitle(date)}
        </h3>
        <span>
          {relativeDay(date, today)}
          {items.length > 0 && ` · ${items.length}건`}
        </span>
        {items.length >= COUNT_LINE_FROM && (
          <span className="ml-auto">
            {SCHEDULE_GROUPS.map((group) => ({
              label: group.label,
              count: items.filter((item) => groupOf(item) === group.value)
                .length,
            }))
              .filter(({ count }) => count > 0)
              .map(({ label, count }) => `${label} ${count}`)
              .join(" · ")}
            {failedCount > 0 && (
              <>
                {" · "}
                <b className="font-semibold text-sz-danger-text">
                  실패 {failedCount}
                </b>
              </>
            )}
          </span>
        )}
      </div>
      <div
        key={dateKey(date)}
        className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]"
      >
        {items.length > 0 ? (
          items.map((item, index) => (
            <ScheduleRow key={`${item.kind}-${index}`} item={item} />
          ))
        ) : (
          <p className="mx-5 border-t border-sz-n-200 py-3 text-[13px] text-sz-n-600">
            {emptyText}
          </p>
        )}
      </div>
    </>
  );
}

const MONTH_BUTTON = cn(
  "flex h-[26px] min-w-[26px] cursor-pointer items-center justify-center rounded-[6px] px-1.5 text-[12px] text-sz-n-600 hover:bg-sz-n-100",
  HOME_FOCUS
);

function Calendar(props: {
  month: Dayjs;
  selected: Dayjs;
  today: Dayjs;
  days: Array<Dayjs>;
  itemsByDate: Map<string, Array<AdminHomeScheduleItem>>;
  onMonthChange: (month: Dayjs) => void;
  onSelect: (date: Dayjs) => void;
}) {
  const { month, selected, today, days, itemsByDate, onMonthChange, onSelect } =
    props;
  const holidays = useBusinessHolidays();
  return (
    <div className="border-r border-sz-n-200 px-4 py-3">
      <div className="mb-0.5 flex h-7 items-center gap-1">
        <b className="mr-auto pl-1.5 text-[15px] font-semibold text-sz-n-900">
          {month.format("YYYY년 M월")}
        </b>
        <button
          type="button"
          aria-label="이전 달"
          className={MONTH_BUTTON}
          onClick={() => onMonthChange(month.subtract(1, "month"))}
        >
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          aria-label="다음 달"
          className={MONTH_BUTTON}
          onClick={() => onMonthChange(month.add(1, "month"))}
        >
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          className={MONTH_BUTTON}
          onClick={() => onMonthChange(today.startOf("month"))}
        >
          오늘
        </button>
      </div>
      <div className="grid grid-cols-7">
        {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
          <p
            key={day}
            className="h-[26px] text-center text-[12px] leading-[26px] text-sz-n-500"
          >
            {day}
          </p>
        ))}
        {days.map((day) => {
          const items = itemsByDate.get(dateKey(day)) ?? [];
          const isOn = day.isSame(selected, "day");
          const isToday = day.isSame(today, "day");
          const isOther = !day.isSame(month, "month");
          const isDayOff =
            day.day() === 0 || day.day() === 6 || !!holidays?.has(dateKey(day));
          return (
            <button
              key={dateKey(day)}
              type="button"
              aria-pressed={isOn}
              aria-current={isToday ? "date" : undefined}
              aria-label={`${dayTitle(day)} 일정 ${items.length}건`}
              onClick={() => onSelect(day)}
              className={cn(
                "flex h-12 cursor-pointer flex-col items-center rounded-[8px] pt-1.5",
                HOME_FOCUS,
                isOn ? "bg-sz-accent-500" : "hover:bg-sz-n-100"
              )}
            >
              <span
                className={cn(
                  "text-[15px] leading-[21px] font-medium tabular-nums",
                  isOn
                    ? "font-semibold text-white"
                    : isToday
                      ? "font-bold text-sz-accent-600"
                      : isOther
                        ? "text-sz-n-300"
                        : isDayOff
                          ? "text-sz-n-500"
                          : "text-sz-n-900"
                )}
              >
                {day.date()}
              </span>
              <span className="mt-1 flex h-[7px] justify-center gap-1">
                {dotsOf(items).map((dot) => (
                  <i
                    key={dot}
                    className={cn(
                      "size-[7px] rounded-full",
                      isOn ? "bg-white" : dot,
                      !isOn && isOther && "opacity-35"
                    )}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex justify-center gap-3.5 pt-2.5 text-[12px] text-sz-n-600">
        {[
          ...SCHEDULE_GROUPS,
          { value: "FAILED", label: "실패", dotClass: FAILED_DOT },
        ].map(({ value, label, dotClass }) => (
          <span key={value} className="flex items-center gap-[5px]">
            <i className={cn("size-[7px] rounded-full", dotClass)} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * 일정(시안 `.sc`) — 왼쪽 달력에는 종류별 점만, 날짜를 누르면 오른쪽에 그날 일정이 시각 순으로 나온다.
 * 일정을 아직 못 받았으면 오늘 것만 먼저 보인다.
 */
export function ScheduleSection(props: {
  asOf: string;
  todayItems: Array<AdminHomeScheduleItem>;
}) {
  const { asOf, todayItems } = props;
  const today = parseServerDateTime(asOf).startOf("day");
  const [picked, setPicked] = useState<Dayjs | null>(null);
  const [pickedMonth, setPickedMonth] = useState<Dayjs | null>(null);
  const selected = picked ?? today;
  const month = pickedMonth ?? today.startOf("month");
  const days = monthGrid(month);
  const { data, isError } = useGetHomeSchedule(
    dateKey(days[0]),
    dateKey(days[days.length - 1])
  );
  const itemsByDate = byDate(data?.items ?? todayItems);

  return (
    <div
      className={cn(
        HOME_CARD,
        "mb-6 grid grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[500px_minmax(0,1fr)]"
      )}
    >
      <Calendar
        month={month}
        selected={selected}
        today={today}
        days={days}
        itemsByDate={itemsByDate}
        onMonthChange={(next) => {
          setPickedMonth(next);
          // 오른쪽 목록이 화면에 없는 날짜로 남지 않게 한다
          setPicked(next.isSame(today, "month") ? today : next);
        }}
        onSelect={setPicked}
      />
      <div className="relative">
        <div className="absolute inset-0 flex flex-col">
          <DayList
            date={selected}
            today={today}
            items={itemsByDate.get(dateKey(selected)) ?? []}
            emptyText={
              data || selected.isSame(today, "day")
                ? "일정이 없습니다"
                : isError
                  ? "일정을 불러오지 못했습니다"
                  : "불러오는 중"
            }
          />
        </div>
      </div>
    </div>
  );
}
