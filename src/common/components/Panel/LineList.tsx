import { SideRow } from "@/common/components/Panel/SideList";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/*
  쓰는 화면(시안 08 · 09)의 왼쪽 목록 — 묶음 제목과 42px 한 줄(제목 · 날짜). `SideList` 안에 놓는다.
*/

/** 시안 `.fl section > h4` — 「배송 2」. 둘째 묶음부터 위에 선 */
export function LineGroup(props: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const { title, count, children } = props;
  return (
    <section className="border-t border-sz-n-200 pb-2 first:border-t-0">
      <h2 className="px-5 pb-2 pt-4 text-[13px] font-semibold leading-5 text-sz-n-900 [section:first-child>&]:pt-3">
        {title}
        <b className="ml-1 font-semibold tabular-nums text-sz-accent-600">
          {count.toLocaleString()}
        </b>
      </h2>
      {children}
    </section>
  );
}

/** 시안 `.fr` — 줄 하나. 순서 손잡이는 `handle`로 앞에 놓는다 */
export function LineRow(props: {
  title: string;
  date: string;
  isOn: boolean;
  isQuiet?: boolean;
  onSelect: () => void;
  handle?: ReactNode;
}) {
  const { title, date, isOn, isQuiet = false, onSelect, handle } = props;
  return (
    <div
      className={cn(
        "flex items-center",
        isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
      )}
    >
      {handle}
      <SideRow
        isOn={isOn}
        onSelect={onSelect}
        className={cn(
          "flex h-[42px] min-w-0 flex-1 items-center pr-5 leading-5",
          !handle && "pl-5"
        )}
      >
        <span
          title={title}
          className={cn(
            "min-w-0 flex-1 truncate text-[14px]",
            isQuiet ? "text-sz-n-600" : "text-sz-n-900"
          )}
        >
          {title}
        </span>
        <span className="ml-3 shrink-0 text-[12px] tabular-nums text-sz-n-600">
          {date}
        </span>
      </SideRow>
    </div>
  );
}
