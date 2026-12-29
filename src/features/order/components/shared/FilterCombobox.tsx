import {
  FILTER_CONTROL,
  POPOVER,
} from "@/features/order/components/shared/filterStyle";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { useDismiss } from "@/features/order/hooks/useDismiss";
import { cn } from "@/lib/utils";
import { useState } from "react";

export interface FilterOption {
  id: string;
  name: string;
}

/** 이름을 입력해 찾는 셀렉트 — 브랜드 · 공구처럼 수가 많은 조건에 쓴다 */
export function FilterCombobox(props: {
  /** 「브랜드」 — 고르지 않았을 때 「브랜드 전체」 */
  noun: string;
  value: string;
  options: Array<FilterOption>;
  onChange: (id: string) => void;
  width: number;
  disabled?: boolean;
  /** 왜 고를 수 없는지 */
  title?: string;
}) {
  const { noun, value, options, onChange, width, disabled, title } = props;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const close = () => {
    setIsOpen(false);
    setQuery("");
  };
  const rootRef = useDismiss<HTMLDivElement>(isOpen, close);

  const allLabel = `${noun} 전체`;
  const selected = options.find((option) => option.id === value);
  const word = query.trim().toLowerCase();
  const rows = [
    ...(word ? [] : [{ id: "", name: allLabel }]),
    ...options.filter((option) => option.name.toLowerCase().includes(word)),
  ];
  const pick = (id: string) => {
    onChange(id);
    close();
  };

  return (
    <div ref={rootRef} className="relative" style={{ width }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={noun}
        disabled={disabled}
        title={title}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        style={MODAL_SELECT_CHEVRON_STYLE}
        className={cn(
          FILTER_CONTROL,
          "w-full pr-8 disabled:cursor-default disabled:bg-sz-n-100 disabled:text-sz-n-500 disabled:hover:border-sz-n-300"
        )}
      >
        <span className="truncate">
          {value ? (selected?.name ?? `${noun} #${value}`) : allLabel}
        </span>
      </button>
      {isOpen && (
        <div className={cn(POPOVER, "left-0 w-[260px] p-1.5")}>
          <input
            autoFocus
            aria-label={`${noun} 이름`}
            placeholder="이름으로 찾기"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && word && rows[0]) pick(rows[0].id);
            }}
            className="mb-1 h-8 w-full rounded-[6px] border border-sz-n-300 px-2.5 text-[13px] outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
          />
          <ul role="listbox" className="max-h-[260px] overflow-y-auto">
            {rows.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.id === value}
                  onClick={() => pick(option.id)}
                  className={cn(
                    "block w-full cursor-pointer truncate rounded-[6px] px-2.5 py-1.5 text-left text-[13px] hover:bg-sz-n-100",
                    FOCUS_RING_INSET,
                    option.id === value && "font-semibold text-sz-accent-600"
                  )}
                >
                  {option.name}
                </button>
              </li>
            ))}
            {rows.length === 0 && (
              <li className="px-2.5 py-2 text-[12px] text-sz-n-600">
                맞는 이름이 없습니다
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
