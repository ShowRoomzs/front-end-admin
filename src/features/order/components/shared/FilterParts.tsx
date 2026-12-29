import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { FILTER_CONTROL } from "@/features/order/components/shared/filterStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/* 주문 · 반품·교환 · 환불 목록이 함께 쓰는 조건 줄 조각 */

/** 글자 줄 아래 조건 줄(46px) */
export function FilterRow(props: { children: ReactNode }) {
  return (
    <div className="flex min-h-[46px] shrink-0 flex-wrap items-center gap-2 border-b border-sz-n-200 px-5 py-1.5">
      {props.children}
    </div>
  );
}

/** 하나만 고르는 조건 — 고르면 바로 적용된다 */
export function FilterSelect<T extends string>(props: {
  ariaLabel: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  const { ariaLabel, value, options, onChange } = props;
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      style={MODAL_SELECT_CHEVRON_STYLE}
      className={cn(FILTER_CONTROL, "appearance-none pr-8")}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** 셀렉트에 보이지 않는 조건 — ×로 지운다 */
export function FilterChip(props: {
  label: string;
  value: string;
  onRemove: () => void;
}) {
  const { label, value, onRemove } = props;
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-[6px] bg-sz-n-100 pl-2.5 pr-1 text-[13px] text-sz-n-600">
      {label}
      <b className="font-medium text-sz-n-900">{value}</b>
      <button
        type="button"
        aria-label={`${label} 조건 지우기`}
        onClick={onRemove}
        className="grid size-5 cursor-pointer place-items-center rounded-[4px] hover:bg-sz-n-200"
      >
        ×
      </button>
    </span>
  );
}

/** 「배수현」 검색 결과 2건 */
export function SearchResultBar(props: {
  keyword: string;
  total: number | undefined;
  /** 「전체 기간에서 찾았습니다」 */
  note: string;
  onClear: () => void;
}) {
  const { keyword, total, note, onClear } = props;
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-sz-n-200 px-5 text-[13px]">
      <b className="font-semibold">
        「{keyword}」 검색 결과
        {total !== undefined && ` ${total.toLocaleString()}건`}
      </b>
      <span className="text-sz-n-600">{note}</span>
      <button
        type="button"
        className={cn(LINK_CLASS, "ml-auto")}
        onClick={onClear}
      >
        검색 지우기
      </button>
    </div>
  );
}
