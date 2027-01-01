import { LoadMoreRow } from "@/common/components/Panel/SideList";
import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import { Fragment, useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export interface PanelColumn<R> {
  key: string;
  header: ReactNode;
  /** px. 비우면 남는 폭을 모두 쓴다(열 하나만 비운다) */
  width?: number;
  /** 창 폭 1280에서의 폭. 1440까지 `width`로 넓어진다 — 비운 열에 읽을 자리를 남길 때 쓴다 */
  narrowWidth?: number;
  align?: "right";
  render: (row: R, isSelected: boolean) => ReactNode;
}

/** 폭을 비운 열의 최소 폭 — 창이 좁아 이보다 줄어들면 표만 가로로 스크롤한다 */
const FLEX_MIN_WIDTH = 100;

function columnWidth(column: {
  width?: number;
  narrowWidth?: number;
}): number | string | undefined {
  const { width, narrowWidth } = column;
  if (!width || !narrowWidth) return width;
  const growth = (width - narrowWidth) / (1440 - 1280);
  return `clamp(${narrowWidth}px, ${narrowWidth}px + (100vw - 1280px) * ${growth}, ${width}px)`;
}

interface PanelTableProps<R> {
  columns: Array<PanelColumn<R>>;
  rows: Array<R>;
  rowKey: (row: R) => number;
  selectedKey: number | null;
  /** 줄을 눌렀을 때 — 요약을 바꾸거나 상세로 간다 */
  onSelect: (key: number) => void;
  /** 줄을 누르면 상세 화면으로 간다 — 위 · 아래 화살표는 초점만 옮기고 Enter로 연다 */
  opensDetail?: boolean;
  /** 줄이 없을 때(불러오는 중 · 빈 목록 · 오류) 표 대신 그린다 */
  placeholder: ReactNode;
  /** 값이 바뀌면 맨 위로 되돌린다 — 탭 · 검색 · 정렬 · 쪽을 이어 붙인 문자열 */
  scrollKey: string;
  /** 쪽 번호 대신 끝까지 내리면 이어 받는 표 */
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  /** 묶음 머리 줄(40px) — 앞줄과 `key`가 달라지는 줄 위에 그린다(「09.22 보낼 금액 5,803,360원」) */
  groupOf?: (row: R) => { key: string; label: ReactNode };
  /** 합계 줄 — 열 `key`마다 넣을 값 */
  footer?: Record<string, ReactNode>;
}

/**
 * 시안 `.mt.m2` — 줄 48px · 머리 36px 고정 · 표 안에서만 스크롤.
 * 줄을 누르거나 위 · 아래 화살표로 옮기면 오른쪽 요약이 바뀐다.
 */
export function PanelTable<R>(props: PanelTableProps<R>) {
  const {
    columns,
    rows,
    rowKey,
    selectedKey,
    onSelect,
    opensDetail = false,
    placeholder,
    scrollKey,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    groupOf,
    footer,
  } = props;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [scrollKey]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: R) => {
    // 줄 안의 링크 · 버튼에서 누른 키는 그 요소의 것이다
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(rowKey(row));
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const step = (from: Element) =>
      (event.key === "ArrowDown"
        ? from.nextElementSibling
        : from.previousElementSibling) as HTMLTableRowElement | null;
    let next = step(event.currentTarget);
    // 묶음 머리 · 합계 줄은 건너뛴다
    while (next && next.dataset.key === undefined) next = step(next);
    if (!next) return;
    next.focus();
    if (!opensDetail) onSelect(Number(next.dataset.key));
  };

  if (rows.length === 0 && !hasMore) {
    return <div className="flex min-h-0 flex-1 flex-col">{placeholder}</div>;
  }

  const minWidth = columns.reduce(
    (sum, column) =>
      sum + (column.narrowWidth ?? column.width ?? FLEX_MIN_WIDTH),
    0
  );

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
      <table
        style={{ minWidth }}
        className="w-full table-fixed border-separate border-spacing-0 text-[12px]"
      >
        <colgroup>
          {columns.map((column) => (
            <col key={column.key} style={{ width: columnWidth(column) }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "sticky top-0 z-[1] h-9 whitespace-nowrap border-b border-sz-n-200 bg-sz-n-50 px-2.5 text-left text-[12px] font-medium text-sz-n-600 first:pl-5 last:pr-5",
                  column.align === "right" && "text-right"
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key = rowKey(row);
            const group = groupOf?.(row);
            const isGroupStart =
              group &&
              (index === 0 || groupOf?.(rows[index - 1]).key !== group.key);
            const isSelected = key === selectedKey;
            const line = (
              <tr
                key={key}
                data-key={key}
                tabIndex={0}
                aria-selected={isSelected}
                onClick={() => onSelect(key)}
                onKeyDown={(event) => handleKeyDown(event, row)}
                className={cn(
                  "cursor-pointer scroll-mt-9",
                  FOCUS_RING_INSET,
                  isSelected ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "h-12 overflow-hidden text-ellipsis whitespace-nowrap border-b border-sz-n-100 px-2.5 tabular-nums text-sz-n-900 first:pl-5 last:pr-5",
                      column.align === "right" && "text-right"
                    )}
                  >
                    {column.render(row, isSelected)}
                  </td>
                ))}
              </tr>
            );
            if (!isGroupStart) return line;
            return (
              <Fragment key={key}>
                <tr>
                  <td
                    colSpan={columns.length}
                    className="h-10 border-b border-sz-n-100 bg-sz-n-50 px-5 tabular-nums text-sz-n-600 [&_b]:font-semibold [&_b]:text-sz-n-900"
                  >
                    {group.label}
                  </td>
                </tr>
                {line}
              </Fragment>
            );
          })}
          {footer && (
            <tr>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "h-12 whitespace-nowrap border-b border-sz-n-100 bg-sz-n-50 px-2.5 font-semibold tabular-nums text-sz-n-900 first:pl-5 last:pr-5",
                    column.align === "right" && "text-right"
                  )}
                >
                  {footer[column.key]}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      {hasMore && (
        <LoadMoreRow isLoading={isLoadingMore} onLoadMore={onLoadMore} />
      )}
    </div>
  );
}

/** 이름 열 글자 — 600 · 고른 줄은 파랑. 길면 …로 줄이고 마우스를 올리면 전체가 보인다 */
export function PanelRowName(props: { name: string; isSelected: boolean }) {
  const { name, isSelected } = props;

  return (
    <b
      title={name}
      className={cn(
        "min-w-0 truncate font-semibold",
        isSelected && "text-sz-accent-600"
      )}
    >
      {name}
    </b>
  );
}

const PAGE_BTN = `h-7 min-w-7 rounded-[6px] px-1.5 text-[13px] tabular-nums ${FOCUS_RING_INSET}`;

/** 처음 · 끝 · 지금 쪽 앞뒤 2쪽 — 사이가 비면 null(…) */
function pageItems(current: number, last: number) {
  const items: Array<number | null> = [];
  for (let page = 1; page <= last; page += 1) {
    if (page === 1 || page === last || Math.abs(page - current) <= 2) {
      items.push(page);
    } else if (items[items.length - 1] !== null) {
      items.push(null);
    }
  }
  return items;
}

/** 시안 `.pg` — 표 아래 쪽 번호(48px · 가운데). 한 쪽뿐이면 그리지 않는다 */
export function PanelPager(props: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { page, onChange } = props;
  const last = Math.max(1, props.totalPages);
  if (last <= 1) return null;

  return (
    <div className="flex h-12 shrink-0 items-center justify-center border-t border-sz-n-200 px-5">
      <nav aria-label="쪽" className="flex items-center gap-1">
        <button
          type="button"
          aria-label="이전 쪽"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={cn(
            PAGE_BTN,
            "cursor-pointer text-sz-n-900 hover:bg-sz-n-100 disabled:cursor-default disabled:bg-transparent disabled:text-sz-n-400"
          )}
        >
          ‹
        </button>
        {pageItems(page, last).map((item, index) =>
          item === null ? (
            <span key={`gap-${index}`} className="px-1 text-sz-n-400">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? "page" : undefined}
              onClick={() => item !== page && onChange(item)}
              className={cn(
                PAGE_BTN,
                item === page
                  ? "cursor-default bg-sz-accent-50 font-semibold text-sz-accent-600"
                  : "cursor-pointer text-sz-n-900 hover:bg-sz-n-100"
              )}
            >
              {item}
            </button>
          )
        )}
        <button
          type="button"
          aria-label="다음 쪽"
          disabled={page >= last}
          onClick={() => onChange(page + 1)}
          className={cn(
            PAGE_BTN,
            "cursor-pointer text-sz-n-900 hover:bg-sz-n-100 disabled:cursor-default disabled:bg-transparent disabled:text-sz-n-400"
          )}
        >
          ›
        </button>
      </nav>
    </div>
  );
}

/** 시안 `.em0` — 표나 요약 자리 가운데의 빈 상태 · 오류 */
export function PanelEmpty(props: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const { title, children, action } = props;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-10 pb-[60px] text-center text-[13px] leading-[1.6] text-sz-n-600">
      {title && (
        <b className="text-[15px] font-semibold text-sz-n-900">{title}</b>
      )}
      {children && <span>{children}</span>}
      {action}
    </div>
  );
}
