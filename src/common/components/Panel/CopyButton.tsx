import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import toast from "@/common/lib/toast";

const COPIED_MS = 1200;

/**
 * 시안 `.cp0` — 「복사」 자리에 체크가 1.2초 보였다가 돌아온다(폭은 그대로 · 알림 없음).
 * 브라우저가 막아 복사하지 못했을 때만 알림으로 알린다.
 */
export function CopyButton(props: { text: string }) {
  const { text } = props;
  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error("복사하지 못했습니다.");
      return;
    }
    setIsCopied(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setIsCopied(false), COPIED_MS);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={isCopied ? "복사했습니다" : `${text} 복사`}
      className={cn(
        LINK_CLASS,
        "relative ml-1 px-1 text-[12px]",
        isCopied &&
          "text-transparent no-underline hover:text-transparent hover:no-underline"
      )}
    >
      복사
      {isCopied && (
        <svg
          viewBox="0 0 12 12"
          className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-sz-accent-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M2.5 6.2 5 8.7l4.6-5.1" />
        </svg>
      )}
    </button>
  );
}
