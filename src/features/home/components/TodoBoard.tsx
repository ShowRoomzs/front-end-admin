import { useBusinessHolidays } from "@/common/hooks/useDue";
import {
  HOME_CARD,
  HOME_FOCUS,
  STAGES,
} from "@/features/home/constants/labels";
import type {
  AdminHomeTodo,
  AdminHomeTodoRow,
  TodoStage,
} from "@/features/home/types";
import { todoRowPath } from "@/features/home/utils/target";
import {
  countOf,
  isDueSoon,
  isUrgent,
  sortWaiting,
  stageOf,
  urgentName,
  urgentSubject,
  urgentTime,
  waitingAge,
  waitingName,
  type TextTone,
} from "@/features/home/utils/todo";
import { cn } from "@/lib/utils";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

type TabValue = "URGENT" | TodoStage;

function toneClass(tone: TextTone) {
  if (tone === "danger") return "font-semibold text-sz-danger-text";
  if (tone === "warn") return "font-semibold text-sz-warning-text";
  return "text-sz-n-600";
}

const ROW = cn(
  "group grid h-[38px] items-center gap-3 border-t border-sz-n-200 text-[13px]",
  HOME_FOCUS
);

/** 급한 일 한 줄(시안 `.tr2`) — 그 건의 상세로 간다 */
function UrgentRow(props: { row: AdminHomeTodoRow; asOf: string }) {
  const { row, asOf } = props;
  const time = urgentTime(row, asOf, useBusinessHolidays());
  const subject = urgentSubject(row);
  return (
    <Link
      to={todoRowPath(row)}
      className={cn(ROW, "grid-cols-[132px_minmax(0,1fr)_auto]")}
    >
      <b className="font-semibold whitespace-nowrap text-sz-n-900 group-hover:text-sz-accent-600">
        {urgentName(row)}
      </b>
      <span className="truncate text-sz-n-600" title={subject}>
        {subject}
      </span>
      <span
        className={cn("text-[12px] whitespace-nowrap", toneClass(time.tone))}
      >
        {time.text}
      </span>
    </Link>
  );
}

/** 업무 종류 한 줄(시안 `.tr2.c`) — 그 업무만 거른 목록으로 간다 */
function WaitingRow(props: { row: AdminHomeTodoRow }) {
  const { row } = props;
  const age = waitingAge(row);
  return (
    <Link
      to={todoRowPath(row)}
      title={row.detail ?? undefined}
      className={cn(ROW, "grid-cols-[minmax(0,1fr)_auto_92px]")}
    >
      <b className="truncate font-semibold text-sz-n-900 group-hover:text-sz-accent-600">
        {waitingName(row)}
      </b>
      <span className="font-semibold tabular-nums text-sz-n-900">
        {row.count}건
      </span>
      <span
        className={cn(
          "text-right text-[12px] whitespace-nowrap",
          toneClass(age.tone)
        )}
      >
        {age.text}
      </span>
    </Link>
  );
}

/** 목록 한쪽(시안 `.tl2 > div`) — 4건을 넘으면 이쪽만 스크롤한다 */
function Pane(props: {
  title: string;
  count: number;
  empty: string;
  children: ReactNode;
}) {
  const { title, count, empty, children } = props;
  return (
    <section
      aria-label={title}
      className="flex min-h-0 min-w-0 flex-col not-first:border-l not-first:border-sz-n-200"
    >
      <h3 className="flex h-9 shrink-0 items-center gap-1.5 px-5 text-[12px] font-semibold text-sz-n-600">
        {title} <b className="font-semibold text-sz-n-900">{count}</b>
      </h3>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 [scrollbar-width:thin]">
        {count > 0 ? (
          children
        ) : (
          <p className="border-t border-sz-n-200 pt-3 text-[13px] text-sz-n-600">
            {empty}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * 할 일(시안 `.td`) — 위 한 줄의 칸을 누르면 아래 목록이 바뀐다. 처음에는 급한 일.
 * 급한 일은 각 칸 숫자 안에 들어 있어 따로 더하지 않는다.
 */
export function TodoBoard(props: { todo: AdminHomeTodo; asOf: string }) {
  const { todo, asOf } = props;
  const [tab, setTab] = useState<TabValue>("URGENT");

  const urgentRows = todo.rows.filter(isUrgent);
  const stages = STAGES.map((stage) => {
    const rows = todo.rows.filter((row) => stageOf(row) === stage.value);
    return {
      ...stage,
      count: countOf(rows),
      urgent: rows.filter(isUrgent),
      waiting: sortWaiting(rows.filter((row) => !isUrgent(row))),
    };
  });
  const tabs = [
    {
      value: "URGENT" as TabValue,
      label: "급한 일",
      count: countOf(urgentRows),
      urgentCount: 0,
    },
    ...stages.map((stage) => ({
      value: stage.value as TabValue,
      label: stage.label,
      count: stage.count,
      urgentCount: countOf(stage.urgent),
    })),
  ];
  const stage = stages.find((item) => item.value === tab);
  const nowRows = urgentRows.filter((row) => !isDueSoon(row));
  const soonRows = urgentRows.filter(isDueSoon);
  const renderUrgent = (rows: Array<AdminHomeTodoRow>) =>
    rows.map((row, index) => (
      <UrgentRow
        key={`${row.queue}-${row.target.id ?? `q${index}`}`}
        row={row}
        asOf={asOf}
      />
    ));

  return (
    <div className={cn(HOME_CARD, "mb-5")}>
      <div
        role="tablist"
        aria-label="할 일"
        className="grid grid-cols-[1.1fr_repeat(5,minmax(0,1fr))_1.25fr] border-b border-sz-n-200 bg-sz-n-50"
      >
        {tabs.map((item) => {
          const isOn = item.value === tab;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={isOn}
              onClick={() => setTab(item.value)}
              className={cn(
                "cursor-pointer px-4 pt-3 pb-[11px] text-left whitespace-nowrap not-first:border-l not-first:border-sz-n-200",
                HOME_FOCUS,
                // 고른 칸은 아래 선을 흰색으로 덮어 목록과 이어 보인다
                isOn ? "bg-white shadow-[0_1px_0_#fff]" : "hover:bg-white"
              )}
            >
              <span
                className={cn(
                  "block text-[13px] leading-[1.6]",
                  isOn ? "font-semibold text-sz-accent-600" : "text-sz-n-700"
                )}
              >
                {item.label}
              </span>
              <strong
                className={cn(
                  "text-[24px] leading-[30px] font-semibold tracking-[-0.01em] tabular-nums",
                  item.value === "URGENT"
                    ? item.count > 0
                      ? "text-sz-danger-text"
                      : "text-sz-n-900"
                    : item.count > 0
                      ? "text-sz-n-900"
                      : "text-sz-n-400"
                )}
              >
                {item.count}
              </strong>
              {item.urgentCount > 0 && (
                <span className="ml-2 text-[12px] text-sz-n-600">
                  급한 일 {item.urgentCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {todo.total === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center gap-1 text-[13px] text-sz-n-600">
          <b className="text-[14px] font-semibold text-sz-n-900">
            지금 처리할 일이 없습니다
          </b>
          <span>새 일이 들어오면 급한 순서대로 여기에 나타납니다.</span>
        </div>
      ) : (
        <div key={tab} className="grid h-48 grid-cols-2">
          {stage ? (
            <>
              <Pane
                title="급한 일"
                count={countOf(stage.urgent)}
                empty="급한 일이 없습니다"
              >
                {renderUrgent(stage.urgent)}
              </Pane>
              <Pane
                title="그 밖"
                count={countOf(stage.waiting)}
                empty="그 밖의 할 일이 없습니다"
              >
                {stage.waiting.map((row) => (
                  <WaitingRow key={row.queue} row={row} />
                ))}
              </Pane>
            </>
          ) : (
            <>
              <Pane
                title="지금 처리"
                count={countOf(nowRows)}
                empty="바로 처리할 일이 없습니다"
              >
                {renderUrgent(nowRows)}
              </Pane>
              <Pane
                title="곧 마감"
                count={countOf(soonRows)}
                empty="곧 마감되는 일이 없습니다"
              >
                {renderUrgent(soonRows)}
              </Pane>
            </>
          )}
        </div>
      )}
    </div>
  );
}
