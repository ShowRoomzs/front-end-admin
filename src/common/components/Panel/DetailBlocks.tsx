import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/*
  상세 화면(13 · 15 · 18) 왼쪽 칸 — 숫자를 누르면 바로 아래 목록이 바뀌고, 그 밑에 정보가 온다.
  `<PanelMain><StatTabs /><StatPane>…</StatPane><InfoArea>…</InfoArea></PanelMain>`
*/

export interface StatTab<T extends string> {
  value: T;
  label: string;
  /** 「13건」 「3,180,000원」 */
  text: string;
  /** 0이면 흐리게 */
  isZero?: boolean;
  /** 숫자 옆 13px(「14.3%」) */
  sub?: string;
}

/** 시안 `.d1 .nb2` — 숫자 칸 */
export function StatTabs<T extends string>(props: {
  tabs: Array<StatTab<T>>;
  value: T;
  onChange: (value: T) => void;
}) {
  const { tabs, value, onChange } = props;

  return (
    <div
      role="tablist"
      className="grid shrink-0 border-b border-sz-n-200 bg-sz-n-50"
      style={{
        gridTemplateColumns: `repeat(${tabs.length}, minmax(max-content, 1fr))`,
      }}
    >
      {tabs.map((tab) => {
        const isOn = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isOn}
            onClick={() => onChange(tab.value)}
            className={cn(
              "cursor-pointer border-l border-sz-n-200 px-4 py-3 text-left first:border-l-0",
              FOCUS_RING_INSET,
              // 고른 칸은 아래 선을 흰색으로 덮어 목록과 이어 보인다
              isOn ? "bg-white shadow-[0_1px_0_#fff]" : "hover:bg-sz-n-100"
            )}
          >
            <span
              className={cn(
                "block text-[12px] leading-5",
                isOn ? "font-semibold text-sz-accent-600" : "text-sz-n-700"
              )}
            >
              {tab.label}
            </span>
            <b
              className={cn(
                "block whitespace-nowrap text-[20px] font-semibold leading-7 tabular-nums",
                tab.isZero
                  ? "text-sz-n-500"
                  : isOn
                    ? "text-sz-accent-600"
                    : "text-sz-n-900"
              )}
            >
              {tab.text}
              {tab.sub && (
                <small className="ml-1.5 text-[13px] font-normal text-sz-n-600">
                  {tab.sub}
                </small>
              )}
            </b>
          </button>
        );
      })}
    </div>
  );
}

/** 시안 `.d1 .ls` — 숫자 아래 목록 자리(280px 고정 · 안에서 스크롤) */
export function StatPane(props: { children: ReactNode }) {
  return (
    <div className="relative flex h-[280px] shrink-0 flex-col overflow-y-auto border-b border-sz-n-200">
      {props.children}
    </div>
  );
}

/** 시안 `.if` — 목록 아래 정보 자리. 안에 `InfoGroup`을 쌓는다 */
export function InfoArea(props: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-1.5 pt-0.5">
      {props.children}
    </div>
  );
}

/** 시안 `.if h4` + `.kv` — 이름 104px · 값, 두 쌍씩 네 열. 안에 `InfoRow`를 놓는다 */
export function InfoGroup(props: {
  title: string;
  action?: ReactNode;
  /** 이름이 길면(약관 동의) 이름 290px · 값 한 쌍만 한 줄에 */
  isWideLabel?: boolean;
  children: ReactNode;
}) {
  const { title, action, isWideLabel = false, children } = props;

  return (
    <section className="border-t border-sz-n-200 pb-2.5 first:border-t-0">
      <h3 className="flex items-baseline gap-2.5 pb-0.5 pt-3 text-[13px] font-semibold leading-6 text-sz-n-900">
        {title}
        {action && <span className="text-[12px] font-normal">{action}</span>}
      </h3>
      <dl
        className={cn(
          "grid gap-x-3 text-[13px] leading-5",
          isWideLabel
            ? "grid-cols-[290px_minmax(0,1fr)]"
            : "grid-cols-[104px_minmax(0,1fr)_104px_minmax(0,1fr)]"
        )}
      >
        {children}
      </dl>
    </section>
  );
}

export function InfoRow(props: {
  label: string;
  /** 값이 길면 한 줄을 다 쓴다(소개 · 배송지) */
  full?: boolean;
  children: ReactNode;
}) {
  const { label, full = false, children } = props;

  return (
    <>
      <dt className="py-1 text-sz-n-600">{label}</dt>
      <dd
        className={cn(
          "min-w-0 py-1 tabular-nums text-sz-n-900 [&_small]:text-[12px] [&_small]:text-sz-n-600",
          full && "col-[2/-1]"
        )}
      >
        {children}
      </dd>
    </>
  );
}
