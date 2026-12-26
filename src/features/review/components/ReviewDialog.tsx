import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { NOTICE_DANGER_CLASS } from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants";
import {
  DIALOG_BTN_DANGER,
  DIALOG_BTN_PRIMARY,
  DIALOG_BTN_SECONDARY,
} from "@/features/review/constants/style";
import { cn } from "@/lib/utils";
import { TriangleAlert } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

/** 승인(400px) · 반려(520px) 창 — 시안 `.modal` */
export function ReviewDialog(props: {
  title: string;
  kind: "approve" | "reject";
  onClose: () => void;
  onConfirm: () => void;
  canConfirm?: boolean;
  isSubmitting: boolean;
  children: ReactNode;
}) {
  const {
    title,
    kind,
    onClose,
    onConfirm,
    canConfirm = true,
    isSubmitting,
    children,
  } = props;
  const confirmLabel = kind === "approve" ? "승인하기" : "반려 처리";

  return (
    <ModalShell
      isOpen
      title={title}
      width={kind === "approve" ? 400 : 520}
      onClose={onClose}
      bodyClassName="max-h-[70vh] overflow-y-auto p-5 text-[12px] leading-[1.7] text-sz-n-700 [&_b]:font-semibold"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={DIALOG_BTN_SECONDARY}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm || isSubmitting}
            className={
              kind === "approve" ? DIALOG_BTN_PRIMARY : DIALOG_BTN_DANGER
            }
          >
            {isSubmitting ? "처리 중" : confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </ModalShell>
  );
}

export function DialogLabel(props: {
  htmlFor: string;
  required?: boolean;
  note?: string;
  children: ReactNode;
}) {
  const { htmlFor, required = false, note, children } = props;
  return (
    <label
      htmlFor={htmlFor}
      className="mt-4 mb-1.5 block text-[12px] font-semibold text-sz-n-600"
    >
      {children}
      {required && <span className="ml-0.5 text-sz-danger-text">*</span>}
      {note && <span className="ml-1 font-normal text-sz-n-500">{note}</span>}
    </label>
  );
}

export function DialogSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={MODAL_SELECT_CHEVRON_STYLE}
      className="h-8 w-full appearance-none rounded-[6px] border border-sz-n-300 bg-white py-1.5 pr-[30px] pl-2.5 text-[13px] leading-none text-sz-n-900 outline-none hover:border-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"
    />
  );
}

export function DialogTextarea(props: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  isInvalid?: boolean;
  /** 한두 줄짜리 입력 — 56px */
  isShort?: boolean;
}) {
  const { id, value, onChange, placeholder, maxLength, isInvalid, isShort } =
    props;
  return (
    <textarea
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      aria-invalid={isInvalid}
      className={cn(
        "block w-full resize-y rounded-[6px] border bg-white px-3 py-2 text-[13px] leading-[1.6] text-sz-n-900 outline-none placeholder:text-sz-n-400",
        isShort ? "min-h-14" : "min-h-24",
        isInvalid
          ? "border-sz-danger-text focus:ring-[3px] focus:ring-sz-danger-bg"
          : "border-sz-n-300 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"
      )}
    />
  );
}

export function DialogHint(props: { isInvalid?: boolean; children: ReactNode }) {
  const { isInvalid, children } = props;
  return (
    <p
      className={cn(
        "mt-1.5 text-[11px]",
        isInvalid ? "text-sz-danger-text" : "text-sz-n-500"
      )}
    >
      {children}
    </p>
  );
}

/** 시안 `.mwarn` — 되돌릴 수 없는 처리 경고 */
export function DialogWarning({ children }: { children: ReactNode }) {
  return (
    <div className={cn(NOTICE_DANGER_CLASS, "mt-4 flex gap-2 font-medium")}>
      <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}
