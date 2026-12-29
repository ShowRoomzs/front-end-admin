import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export interface PanelListRow {
  id: number;
  name: ReactNode;
  /** 첫 줄 오른쪽 12px — 기한(`DueText`)이나 처리일 */
  right?: ReactNode;
  /** 둘째 줄 12px — 빈 값은 빼고 「 · 」로 잇는다 */
  meta?: Array<ReactNode>;
}

/**
 * 320px 목록(시안 `.li0`) — 줄을 누르거나 위 · 아래 화살표로 옮기면 내용이 바뀐다.
 * 끝까지 내리면 `onLoadMore`로 이어서 부른다. 줄이 없으면 `placeholder`(`PanelEmpty`)를 그린다.
 */
export function PanelList(props: {
  rows: Array<PanelListRow>;
  selectedId: number | null;
  onSelect: (id: number) => void;
  placeholder: ReactNode;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const {
    rows,
    selectedId,
    onSelect,
    placeholder,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
  } = props;

  const selectedRef = useRef<HTMLButtonElement>(null);
  const isSelectedLoaded = rows.some((row) => row.id === selectedId);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId, isSelectedLoaded]);

  const moreRef = useRef<HTMLDivElement>(null);
  const canLoadMore = hasMore && !isLoadingMore;
  useEffect(() => {
    const target = moreRef.current;
    if (!target || !canLoadMore) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onLoadMore?.();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoadMore, onLoadMore]);

  if (rows.length === 0 && !hasMore) {
    return <div className="flex min-h-0 flex-1 flex-col">{placeholder}</div>;
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {rows.map((row) => {
        const isOn = row.id === selectedId;
        const meta = (row.meta ?? []).filter(Boolean);
        return (
          <button
            key={row.id}
            ref={isOn ? selectedRef : undefined}
            type="button"
            aria-current={isOn ? "true" : undefined}
            onClick={() => onSelect(row.id)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              const next = (
                event.key === "ArrowDown"
                  ? event.currentTarget.nextElementSibling
                  : event.currentTarget.previousElementSibling
              ) as HTMLElement | null;
              if (next instanceof HTMLButtonElement) {
                next.focus();
                next.click();
              }
            }}
            className={cn(
              "block w-full cursor-pointer border-b border-sz-n-200 px-5 py-3 text-left leading-5",
              FOCUS_RING_INSET,
              isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
            )}
          >
            <span className="flex justify-between gap-2 text-[13px]">
              <b className="truncate font-semibold text-sz-n-900">{row.name}</b>
              {row.right && (
                <span className="shrink-0 text-[12px] tabular-nums text-sz-n-600">
                  {row.right}
                </span>
              )}
            </span>
            {meta.length > 0 && (
              <span className="block truncate text-[12px] tabular-nums text-sz-n-600">
                {meta.map((item, index) => (
                  <span key={index}>
                    {index > 0 && " · "}
                    {item}
                  </span>
                ))}
              </span>
            )}
          </button>
        );
      })}
      {hasMore && (
        <div
          ref={moreRef}
          className="py-3 text-center text-[12px] text-sz-n-600"
        >
          불러오는 중
        </div>
      )}
    </div>
  );
}
