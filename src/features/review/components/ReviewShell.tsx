import { REVIEW_BTN } from "@/features/review/constants/style";
import { useState } from "react";
import type { ReactNode } from "react";

/**
 * 심사 화면 틀(시안 02 · 03 · 05 `.ti0` + `.pn.v1`) — 왼쪽 신청 목록 296px, 오른쪽 신청 내용.
 * 화면 높이를 채우고 두 칸이 따로 스크롤된다. 창이 좁으면 목록이 위로 올라간다.
 */
export default function ReviewShell(props: {
  title: string;
  /** 검색칸 안내 — 「브랜드명」 */
  searchLabel: string;
  keyword: string;
  onSearch: (keyword: string) => void;
  list: ReactNode;
  children: ReactNode;
}) {
  const { title, searchLabel, keyword, onSearch, list, children } = props;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3.5 flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-sz-n-900">
          {title}
        </h1>
        <SearchForm
          // 주소의 검색어가 바뀌면(뒤로 가기 · 검색어 지우기) 입력칸도 맞춘다
          key={keyword}
          label={searchLabel}
          keyword={keyword}
          onSearch={onSearch}
        />
      </div>
      <div className="@container flex min-h-[560px] flex-1 flex-col">
        <div className="grid min-h-[920px] flex-1 grid-cols-1 grid-rows-[240px_minmax(0,1fr)] overflow-hidden rounded-[8px] border border-sz-n-200 bg-white @[720px]:grid-cols-[296px_minmax(0,1fr)] @[720px]:min-h-0 @[720px]:grid-rows-[minmax(0,1fr)]">
          <div className="flex min-h-0 flex-col border-b border-sz-n-200 bg-sz-n-50 @[720px]:border-r @[720px]:border-b-0">
            {list}
          </div>
          <div className="@container flex min-h-0 min-w-0 flex-col">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function SearchForm(props: {
  label: string;
  keyword: string;
  onSearch: (keyword: string) => void;
}) {
  const { label, keyword, onSearch } = props;
  const [value, setValue] = useState(keyword);

  return (
    <form
      role="search"
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
    >
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={label}
        aria-label={`${label} 검색`}
        className="h-[34px] w-[220px] rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"
      />
      <button type="submit" className={REVIEW_BTN}>
        검색
      </button>
    </form>
  );
}

/** 시안 `.em0` — 칸 가운데 안내 */
export function ReviewEmpty(props: { title?: string; children?: ReactNode }) {
  const { title, children } = props;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center text-[13px] text-sz-n-600">
      {title && (
        <b className="text-[15px] font-semibold text-sz-n-900">{title}</b>
      )}
      {children}
    </div>
  );
}
