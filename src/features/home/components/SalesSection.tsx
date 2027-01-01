import { parseServerDateTime } from "@/common/utils/formatDate";
import { HOME_CARD, TODAY_METRICS } from "@/features/home/constants/labels";
import type {
  AdminHomeMetricsToday,
  HomePaidSales,
} from "@/features/home/types";
import {
  axisText,
  chartStep,
  formatNumber,
  serverClock,
} from "@/features/home/utils/format";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";

/** 최근 14일 하루 거래액(시안 `.bars`) — 오늘 막대는 지금까지의 값이라 연하게 */
function DailyBars(props: { days: HomePaidSales["days"]; asOf: string }) {
  const { days, asOf } = props;
  const step = chartStep(Math.max(...days.map((day) => day.amount)));
  const top = step * 3;
  return (
    <>
      <div className="relative mt-[18px] ml-11 grid h-[114px] grid-cols-14 border-b border-sz-n-300">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="absolute inset-x-0 border-t border-sz-n-200"
            style={{ bottom: `${(n / 3) * 100}%` }}
          >
            <span className="absolute -top-[9px] right-full mr-2 text-[11px] whitespace-nowrap text-sz-n-500">
              {axisText(step * n)}
            </span>
          </div>
        ))}
        {days.map((day, index) => {
          const isToday = index === days.length - 1;
          const height = `${(day.amount / top) * 100}%`;
          const label = `${dayjs(day.date).format("MM.DD")} · ${formatNumber(day.amount)}원`;
          return (
            <div
              key={day.date}
              role="img"
              aria-label={isToday ? `${label}(지금까지)` : label}
              className="group relative flex items-end justify-center"
            >
              <i
                className={cn(
                  "w-[22px] rounded-t-[4px]",
                  isToday
                    ? "border border-b-0 border-sz-accent-500 bg-sz-accent-100"
                    : "bg-sz-accent-500"
                )}
                style={{ height }}
              />
              {isToday && (
                <span
                  className="absolute text-[11px] font-semibold whitespace-nowrap text-sz-n-900 group-hover:hidden"
                  style={{ bottom: `calc(${height} + 3px)` }}
                >
                  {serverClock(asOf)}까지
                </span>
              )}
              <span
                className={cn(
                  "absolute z-10 hidden rounded-[6px] bg-sz-n-900 px-2 py-1 text-[11px] whitespace-nowrap text-white group-hover:block",
                  isToday && "right-0"
                )}
                style={{ bottom: `calc(${height} + 4px)` }}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="ml-11 grid grid-cols-14 pt-[5px] text-center text-[11px] tabular-nums text-sz-n-600"
      >
        {days.map((day) => (
          <span key={day.date}>{dayjs(day.date).format("MM.DD")}</span>
        ))}
      </div>
    </>
  );
}

/** 오늘 숫자 4개 — 어제 같은 시각과 나란히, 증감 색은 쓰지 않는다 */
function TodayNumbers(props: { metrics: AdminHomeMetricsToday }) {
  return (
    <dl className="grid grid-cols-1 border-l border-sz-n-200 [&>div:not(:first-child)]:border-t">
      {TODAY_METRICS.map(({ key, label, unit }) => {
        const item = props.metrics.items.find((metric) => metric.key === key);
        return (
          <div
            key={key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center border-sz-n-200 px-5"
          >
            <dt className="text-[13px] font-medium text-sz-n-900">
              {label}
              {item && (
                <span className="block text-[12px] font-normal text-sz-n-600">
                  어제 같은 시각 {formatNumber(item.yesterdaySameTime)}
                  {unit}
                </span>
              )}
            </dt>
            <dd className="text-[22px] font-semibold tabular-nums text-sz-n-900">
              {item ? formatNumber(item.today) : "–"}
              {item && (
                <small className="ml-px text-[12px] font-medium text-sz-n-600">
                  {unit}
                </small>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** 거래액과 오늘 숫자(시안 `.c1`) */
export function SalesSection(props: {
  sales: HomePaidSales;
  metrics: AdminHomeMetricsToday;
}) {
  const { sales, metrics } = props;
  return (
    <div className={cn(HOME_CARD, "mb-5 grid grid-cols-[minmax(0,1fr)_340px]")}>
      <div className="px-5 pt-3.5 pb-2.5">
        <div className="flex items-end justify-between text-[12px] text-sz-n-600">
          <div>
            <p>{parseServerDateTime(metrics.asOf).format("M월")} 결제 거래액</p>
            <strong className="text-[26px] leading-[1.25] font-semibold tracking-[-0.02em] tabular-nums text-sz-n-900">
              {formatNumber(sales.monthAmount)}
              <small className="ml-0.5 text-[14px] font-medium">원</small>
            </strong>
          </div>
          <p>최근 14일 · 하루 결제 거래액(원)</p>
        </div>
        <DailyBars days={sales.days} asOf={metrics.asOf} />
      </div>
      <TodayNumbers metrics={metrics} />
    </div>
  );
}
