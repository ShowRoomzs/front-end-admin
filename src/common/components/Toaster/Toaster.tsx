import toast, {
  useToastItems,
  type ToastItem,
  type ToastKind,
} from "@/common/lib/toast";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const DURATION_MS = 4000;
/** [보기]가 있으면 누를 시간을 더 준다 */
const DURATION_WITH_ACTION_MS = 6000;
const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sz-accent-500";

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === "loading") {
    return (
      <svg
        viewBox="0 0 18 18"
        className="mt-px size-[18px] shrink-0 animate-[spin_.9s_linear_infinite] motion-reduce:animate-none"
        fill="none"
        strokeWidth="2.4"
        aria-hidden
      >
        <circle cx="9" cy="9" r="7.5" className="stroke-sz-n-200" />
        <path
          d="M9 1.5A7.5 7.5 0 0 1 16.5 9"
          className="stroke-sz-accent-500"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  const fill = {
    success: "fill-sz-success-text",
    info: "fill-sz-n-500",
    error: "fill-sz-danger-text",
  }[kind];
  const path = {
    success: "m5.4 9.3 2.4 2.4 4.8-5",
    info: "M9 8.3v4.6M9 5.3v.1",
    error: "M9 4.8v4.9M9 12.7v.1",
  }[kind];
  return (
    <svg viewBox="0 0 18 18" className="mt-px size-[18px] shrink-0" aria-hidden>
      <circle cx="9" cy="9" r="9" className={fill} />
      <path
        d={path}
        fill="none"
        stroke="#fff"
        strokeWidth={kind === "success" ? 1.7 : 1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ToastCard({ item }: { item: ToastItem }) {
  const { id, kind, message, description, action } = item;
  const [isPaused, setIsPaused] = useState(false);
  const closesItself = kind === "success" || kind === "info";

  useEffect(() => {
    if (!closesItself || isPaused) return;
    const timer = window.setTimeout(
      () => toast.dismiss(id),
      action ? DURATION_WITH_ACTION_MS : DURATION_MS
    );
    return () => window.clearTimeout(timer);
  }, [action, closesItself, id, isPaused]);

  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="pointer-events-auto flex items-start gap-2.5 rounded-[8px] border border-sz-n-200 bg-white py-3 pl-3.5 pr-2.5 text-[13px] leading-5 text-sz-n-900 shadow-[0_4px_16px_rgba(26,27,31,0.1)]"
    >
      <ToastIcon kind={kind} />
      <div className="min-w-0 flex-1 break-keep font-medium [overflow-wrap:anywhere]">
        {message}
        {description && (
          <small className="mt-0.5 block text-[12px] font-normal leading-[18px] text-sz-n-600">
            {description}
          </small>
        )}
      </div>
      {action && (
        <button
          type="button"
          onClick={() => {
            toast.dismiss(id);
            action.onClick();
          }}
          className={`h-5 shrink-0 whitespace-nowrap rounded-[4px] px-1 font-medium text-sz-accent-600 underline-offset-2 hover:underline ${FOCUS}`}
        >
          {action.label}
        </button>
      )}
      {kind !== "loading" && (
        <button
          type="button"
          aria-label="닫기"
          onClick={() => toast.dismiss(id)}
          className={`size-5 shrink-0 rounded-[4px] p-1 text-sz-n-500 hover:bg-sz-n-100 hover:text-sz-n-900 ${FOCUS}`}
        >
          <svg
            viewBox="0 0 12 12"
            className="block size-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="m2 2 8 8M10 2l-8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** 오른쪽 위(위 72 · 오른쪽 24 · 너비 360)에 3개까지 쌓인다. 새것이 위 */
export default function Toaster() {
  const items = useToastItems();
  return createPortal(
    <div className="pointer-events-none fixed right-6 top-[72px] z-[100] flex w-[360px] max-w-[calc(100vw-48px)] flex-col gap-2">
      {items.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>,
    document.body
  );
}
