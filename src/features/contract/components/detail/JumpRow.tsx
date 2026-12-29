import { FOCUS_RING_INSET } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const ROW =
  "-mx-2 grid w-[calc(100%+16px)] grid-cols-[116px_minmax(0,1fr)_14px] gap-x-3 rounded-[6px] px-2 py-1.5 text-left text-[13px] leading-5 text-sz-n-900";

/** 시안 `.jk` — 누르면 왼쪽 계약서의 그 자리로 간다. 찾아갈 자리가 없으면 글자만 보인다 */
export default function JumpRow(props: {
  label: string;
  /** 값 아래 12px */
  note?: ReactNode;
  onJump?: () => void;
  children: ReactNode;
}) {
  const { label, note, onJump, children } = props;
  const body = (
    <>
      <span className="text-sz-n-600">{label}</span>
      <span className="whitespace-pre-line break-keep [overflow-wrap:anywhere] [&_b]:font-semibold">
        {children}
        {note && (
          <small className="block text-[12px] leading-[18px] text-sz-n-600">
            {note}
          </small>
        )}
      </span>
    </>
  );
  if (!onJump) return <div className={ROW}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onJump}
      className={cn(
        ROW,
        "group cursor-pointer hover:bg-sz-n-100",
        FOCUS_RING_INSET
      )}
    >
      {body}
      <span
        aria-hidden
        className="text-right text-sz-n-400 group-hover:text-sz-n-700"
      >
        ‹
      </span>
    </button>
  );
}
