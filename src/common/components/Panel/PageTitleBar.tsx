import { FOCUS_RING, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * 시안 `.ti0` — 목록 화면 제목 줄(제목 20px · 옆 링크 · 오른쪽 검색).
 * 제목은 왼쪽 메뉴 이름과 똑같이 적는다. 틀은 제목을 그리지 않으므로 화면마다 이것을 맨 위에 둔다.
 */
export function PageTitleBar(props: {
  title: string;
  /** 제목 옆 링크(카테고리 · 고시 양식 보기) */
  aside?: ReactNode;
  /** ← 버튼이 필요한 하위 화면 */
  back?: ReactNode;
  children?: ReactNode;
}) {
  const { title, aside, back, children } = props;

  return (
    <div className="mb-3.5 flex min-h-8 shrink-0 items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        {back}
        <h1 className="shrink-0 text-[20px] font-semibold tracking-[-0.01em] text-sz-n-900">
          {title}
        </h1>
        {aside}
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </div>
  );
}

/**
 * 목록 검색 — [검색]이나 Enter로 찾고, 칸을 비우면 바로 전체로 돌아간다.
 * 주소의 검색어가 바깥에서 바뀌면(뒤로 가기 · 검색 지우기) `key={keyword}`로 다시 그린다.
 */
export function PanelSearch(props: {
  keyword: string;
  placeholder: string;
  ariaLabel: string;
  /** 목록 머리 안에 놓는 짧은 칸은 200 */
  width?: number;
  onSearch: (keyword: string) => void;
}) {
  const { keyword, placeholder, ariaLabel, width = 360, onSearch } = props;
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
        aria-label={ariaLabel}
        className="h-[34px] max-w-[40vw] rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
        style={{ width }}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          if (event.target.value === "" && keyword) onSearch("");
        }}
      />
      <button type="submit" className={PANEL_BTN}>
        검색
      </button>
    </form>
  );
}

/** 시안 `.bk` — ← 버튼 36px */
export function BackButton(props: { label: string; onClick: () => void }) {
  const { label, onClick } = props;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid -my-0.5 size-9 shrink-0 cursor-pointer place-items-center rounded-[8px] border border-sz-n-300 bg-white text-sz-n-700 hover:border-sz-n-400 hover:bg-sz-n-100 hover:text-sz-n-900 ${FOCUS_RING}`}
    >
      <svg
        viewBox="0 0 18 18"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M14.5 9h-11M8 4.5 3.5 9 8 13.5" />
      </svg>
    </button>
  );
}

/** 목록에서 상세로 갈 때 `<Link state>`에 싣는 값 — 보던 탭 · 정렬 · 쪽 · 고른 줄 */
export interface FromListState {
  listSearch: string;
}

/**
 * 시안 `.bh0` — 상세 화면 제목 줄(← · 이름 20px · 상태와 번호 13px 한 줄 · 오른쪽 단계).
 * ←는 보던 목록으로 돌아간다. 목록에서 `<Link state={{ listSearch: location.search }}>`로 들어왔으면
 * 그 탭 · 정렬 · 쪽 · 고른 줄까지 그대로 열리고, 주소로 바로 들어왔으면 목록 첫 화면으로 간다.
 */
export function DetailTitleBar(props: {
  title: string;
  /** 「활성 · BRD-1042 · 2026.02.27 가입」 */
  meta?: ReactNode;
  listPath: string;
  /** 「브랜드 목록으로」 */
  backLabel: string;
  /** 오른쪽 끝 — 진행 단계(`StepTrail`) */
  children?: ReactNode;
}) {
  const { title, meta, listPath, backLabel, children } = props;
  const navigate = useNavigate();
  const { state } = useLocation();
  const listSearch = (state as FromListState | null)?.listSearch ?? "";

  return (
    <div className="mb-3.5 flex min-h-8 shrink-0 items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <BackButton
          label={backLabel}
          onClick={() => navigate(`${listPath}${listSearch}`)}
        />
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="truncate text-[20px] font-semibold leading-[26px] tracking-[-0.01em] text-sz-n-900">
            {title}
          </h1>
          {meta && (
            <p className="shrink-0 text-[13px] leading-5 text-sz-n-600">
              {meta}
            </p>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
