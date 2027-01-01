import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { PANEL_PAGE_SIZES } from "@/common/hooks/useListUrlState";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface PanelTab<T extends string> {
  value: T;
  label: string;
  /** 불러오지 못했으면 `undefined` — 「–」로 그린다 */
  count: number | undefined;
  /** 기한을 넘긴 일이 섞였으면 숫자를 빨갛게 */
  isUrgent?: boolean;
  /** 숫자를 두지 않는 줄(이슈 · 스레드) */
  isCountHidden?: boolean;
}

/** 시안 `.tb0` — 목록 맨 위 글자 줄(46px). 오른쪽에 `PanelSelect`를 놓는다. 창이 좁아 한 줄에 안 들어가면 선택칸이 아래 줄로 내려간다(탭이 가려지지 않게) */
export function PanelToolbar<T extends string>(props: {
  tabs: Array<PanelTab<T>>;
  value: T;
  onChange: (value: T) => void;
  children?: ReactNode;
}) {
  const { tabs, value, onChange, children } = props;

  return (
    <div className="flex min-h-[46px] shrink-0 flex-wrap items-center gap-1 border-b border-sz-n-200 px-3 py-2 text-[13px]">
      <div
        role="tablist"
        className="flex min-w-0 max-w-full gap-1 overflow-x-auto [scrollbar-width:none]"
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
                "h-7 cursor-pointer whitespace-nowrap rounded-[6px] px-2",
                FOCUS_RING_INSET,
                isOn
                  ? "font-semibold text-sz-accent-600 hover:bg-sz-accent-50"
                  : "text-sz-n-600 hover:bg-sz-n-100 hover:text-sz-n-900"
              )}
            >
              {tab.label}
              {!tab.isCountHidden && (
                <b
                  className={cn(
                    "ml-1 font-semibold tabular-nums",
                    tab.isUrgent
                      ? "text-sz-danger-text"
                      : !isOn && "text-sz-n-900"
                  )}
                >
                  {tab.count?.toLocaleString() ?? "–"}
                </b>
              )}
            </button>
          );
        })}
      </div>
      {children && (
        <div className="ml-auto flex shrink-0 items-center gap-1">
          {children}
        </div>
      )}
    </div>
  );
}

export interface PanelSelectOption<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

/** 시안 `.srt` — 탭 줄 오른쪽 셀렉트(테두리 없음 · 12px · 고른 글자만큼의 폭) */
export function PanelSelect<T extends string | number>(props: {
  ariaLabel: string;
  value: T;
  options: Array<PanelSelectOption<T>>;
  onChange: (value: T) => void;
}) {
  const { ariaLabel, value, options, onChange } = props;

  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => {
        const picked = options.find(
          (option) => String(option.value) === event.target.value
        );
        if (picked) onChange(picked.value);
      }}
      className={`field-sizing-content h-7 cursor-pointer rounded-[6px] px-1.5 text-[12px] text-sz-n-700 hover:bg-sz-n-100 hover:text-sz-n-900 ${FOCUS_RING_INSET}`}
    >
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** 처리할 일의 정렬 — 늘 기한 순이라 고를 것이 하나다 */
export function DueSortSelect() {
  return (
    <PanelSelect
      ariaLabel="정렬"
      value="DUE"
      options={[{ value: "DUE", label: "기한 가까운 순" }]}
      onChange={() => undefined}
    />
  );
}

/** 한 쪽에 보이는 개수 */
export function PanelSizeSelect(props: {
  value: number;
  onChange: (size: number) => void;
}) {
  return (
    <PanelSelect
      ariaLabel="한 쪽에 보이는 개수"
      value={props.value}
      options={PANEL_PAGE_SIZES.map((size) => ({
        value: size,
        label: `${size}개씩`,
      }))}
      onChange={props.onChange}
    />
  );
}
