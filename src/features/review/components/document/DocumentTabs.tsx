import type { ReviewDocument } from "@/features/review/types";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";

const EDITABLE = "input, textarea, select, [contenteditable='true']";

/**
 * 서류 이름 탭(시안 `.vb .tl` · 05 `.fn`) — 누르거나 ← → 키로 옮긴다.
 * 서류를 끌거나 확대한 뒤에도 키가 듣도록 창 전체에서 받고, 글을 쓰는 중이거나 승인 · 반려 창이 떠 있으면 받지 않는다.
 */
export default function DocumentTabs(props: {
  documents: Array<ReviewDocument>;
  index: number;
  onChange: (index: number) => void;
  /** 승인 · 반려 창이 떠 있다 */
  isPaused: boolean;
  /** 썸네일을 눌러 들어왔을 때 처음 켜진 탭으로 포커스를 옮긴다 */
  focusOnMount?: boolean;
}) {
  const { documents, index, onChange, isPaused, focusOnMount = false } = props;
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusOnMount) {
      listRef.current
        ?.querySelector<HTMLElement>("[aria-selected='true']")
        ?.focus();
    }
  }, [focusOnMount]);

  useEffect(() => {
    if (isPaused || documents.length < 2) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const step =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const target = event.target as HTMLElement | null;
      if (
        step === 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        target?.closest?.(EDITABLE)
      ) {
        return;
      }
      event.preventDefault();
      const next = (index + step + documents.length) % documents.length;
      onChange(next);
      if (listRef.current?.contains(target)) {
        listRef.current.querySelectorAll<HTMLElement>("[role='tab']")[
          next
        ]?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [documents.length, index, isPaused, onChange]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="제출 서류"
      className="flex min-w-0 gap-1 overflow-x-auto"
    >
      {documents.map((document, position) => {
        const isOn = position === index;
        return (
          <button
            key={document.key}
            type="button"
            role="tab"
            aria-selected={isOn}
            tabIndex={isOn ? 0 : -1}
            onClick={() => onChange(position)}
            className={cn(
              "h-[30px] shrink-0 rounded-[6px] px-2.5 whitespace-nowrap outline-none hover:bg-sz-n-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500",
              isOn ? "font-semibold text-sz-accent-600" : "text-sz-n-600"
            )}
          >
            {document.label}
          </button>
        );
      })}
    </div>
  );
}
