import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";

/*
  왼쪽 목록(시안 06 · 11 · 20a · 20b) — 줄 모양이 화면마다 달라 줄 안은 화면이 그린다.
  여기는 스크롤 · 이어 받기 · 위아래 화살표 · 고른 줄이 보이게 하는 일만 맡는다.
*/

/** 목록 끝 — 화면에 들어오면 이어 받는다 */
export function LoadMoreRow(props: {
  isLoading: boolean;
  onLoadMore?: () => void;
}) {
  const { isLoading, onLoadMore } = props;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = ref.current;
    if (!target || isLoading) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onLoadMore?.();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [isLoading, onLoadMore]);

  return (
    <div ref={ref} className="py-3 text-center text-[12px] text-sz-n-600">
      불러오는 중
    </div>
  );
}

/** 세로로 스크롤하는 목록. 끝까지 내리면 `onLoadMore` */
export function SideList(props: {
  /** 바뀌면 맨 위로 — 탭 · 검색을 이어 붙인 문자열 */
  scrollKey: string;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  children: ReactNode;
}) {
  const {
    scrollKey,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    children,
  } = props;
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [scrollKey]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button[data-side-row]"
      )
    );
    const index = rows.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = rows[index + (event.key === "ArrowDown" ? 1 : -1)];
    next?.focus();
    next?.click();
  };

  return (
    <div
      ref={scrollRef}
      onKeyDown={handleKeyDown}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      {children}
      {hasMore && (
        <LoadMoreRow isLoading={isLoadingMore} onLoadMore={onLoadMore} />
      )}
    </div>
  );
}

/** 목록 한 줄. 여백과 바탕은 화면이 `className`으로 정한다 */
export function SideRow(props: {
  isOn: boolean;
  onSelect: () => void;
  className?: string;
  children: ReactNode;
}) {
  const { isOn, onSelect, className, children } = props;
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isOn) ref.current?.scrollIntoView({ block: "nearest" });
  }, [isOn]);

  return (
    <button
      ref={ref}
      type="button"
      data-side-row
      aria-current={isOn ? "true" : undefined}
      onClick={onSelect}
      className={cn(
        "block w-full cursor-pointer text-left",
        FOCUS_RING_INSET,
        className
      )}
    >
      {children}
    </button>
  );
}

/** 시안 `.gs section > h4` — 「답할 것 2」 「최근 대화」. 둘째 묶음부터 위에 선 */
export function SideGroup(props: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  const { title, count, children } = props;
  return (
    <section className="mt-2 border-t border-sz-n-200 first:mt-0 first:border-t-0">
      <h2 className="px-5 pb-1.5 pt-3.5 text-[13px] font-semibold leading-5 text-sz-n-900">
        {title}
        {count !== undefined && (
          <b className="ml-1 font-semibold tabular-nums text-sz-accent-600">
            {count.toLocaleString()}
          </b>
        )}
      </h2>
      {children}
    </section>
  );
}

/** 시안 `.no1` — 목록 자리의 한 줄 안내 */
export function SideNote(props: { children: ReactNode }) {
  return (
    <p className="break-keep px-5 py-12 text-center text-[13px] leading-5 text-sz-n-600">
      {props.children}
    </p>
  );
}
