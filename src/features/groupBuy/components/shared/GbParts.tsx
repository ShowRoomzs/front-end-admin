import {
  NOTICE_DANGER_CLASS,
  NOTICE_INFO_CLASS,
} from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/features/groupBuy/constants/params";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

/* 정산 관리 창이 쓰는 조각(.modal 520 · .mlabel · .msel · .mta · .mwarn). 공구 화면은 공통 창을 쓴다 */

/** 시안 `.mwarn` — 기본 위험색(!) · `info`는 정보색(i) */
export function MWarn(props: {
  children: ReactNode;
  info?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        props.info ? NOTICE_INFO_CLASS : NOTICE_DANGER_CLASS,
        "mt-4 flex gap-2",
        props.className
      )}
    >
      <span>{props.info ? "i" : "!"}</span>
      <span>{props.children}</span>
    </div>
  );
}

export function GbModal(props: {
  title: string;
  width?: number;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const { title, width = 520, onClose, footer, children } = props;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [handleKeyDown]);

  return (
    // 바깥 클릭으로 닫지 않는다 — 입력한 사유가 빗나간 클릭 한 번에 날아가면 안 된다
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.4)]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gb-modal-title"
        className="flex max-h-[90vh] flex-col overflow-hidden rounded-[8px] bg-white shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]"
        style={{ width }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-sz-n-200 px-5 py-3.5">
          <h2
            id="gb-modal-title"
            className="text-[13px] font-semibold text-sz-n-900"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="text-sz-n-400 hover:text-sz-n-600"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-5 text-[12px] leading-[1.7] text-sz-n-700">
          {children}
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-sz-n-200 px-5 py-3">
          {footer}
        </div>
      </div>
    </div>
  );
}

export function MLabel(props: { children: ReactNode; required?: boolean }) {
  return (
    <label className="mb-1 mt-4 block text-[12px] font-medium text-sz-n-600">
      {props.children}
      {props.required && <span className="ml-0.5 text-sz-danger-text">*</span>}
    </label>
  );
}

export function MHint(props: { children: ReactNode }) {
  return <p className="mt-1.5 text-[11px] text-sz-n-500">{props.children}</p>;
}

const MFIELD =
  "w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50";

/** 시안 `.msel` — 32px */
export function MSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, style, ...rest } = props;
  return (
    <select
      {...rest}
      style={{ ...MODAL_SELECT_CHEVRON_STYLE, ...style }}
      className={cn(
        MFIELD,
        "h-8 cursor-pointer appearance-none py-0 pr-8",
        className
      )}
    />
  );
}

/** 시안 `.mta` — 대부분 70px로 줄여 쓴다 */
export function MTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return (
    <textarea
      {...rest}
      className={cn(
        MFIELD,
        "min-h-[70px] resize-y pb-1.5 pt-[7px] leading-[1.6]",
        className
      )}
    />
  );
}
