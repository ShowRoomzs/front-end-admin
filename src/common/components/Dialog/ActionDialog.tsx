import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  PANEL_BTN,
  PANEL_BTN_DANGER,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { cn } from "@/lib/utils";
import { TriangleAlert } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

/**
 * 확인 창(DS 10장 `.modal` 520) — 누구에게 무엇을 하는지 한두 문장, 왼쪽 [닫기], 오른쪽 마지막 버튼.
 * 마지막 버튼은 제목과 같은 말을 쓴다. 멈추거나 거절하거나 지우는 결정은 `isDanger`(빨강).
 * 필수 칸이 비면 `canConfirm={false}`로 못 누르게만 한다. 실패하면 창과 쓰던 글을 그대로 둔다.
 */
export function ActionDialog(props: {
  title: string;
  confirmLabel: string;
  isDanger?: boolean;
  canConfirm?: boolean;
  isSubmitting?: boolean;
  width?: number;
  onClose: () => void;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const {
    title,
    confirmLabel,
    isDanger = false,
    canConfirm = true,
    isSubmitting = false,
    width,
    onClose,
    onConfirm,
    children,
  } = props;

  return (
    <ModalShell
      isOpen
      title={title}
      width={width}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            닫기
          </button>
          <button
            type="button"
            className={isDanger ? PANEL_BTN_DANGER : PANEL_BTN_PRIMARY}
            disabled={!canConfirm || isSubmitting}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </ModalShell>
  );
}

/** 시안 `.mlabel` — 입력 칸 이름. 글자 수(`counter`)는 오른쪽 끝에 적는다 */
export function DialogLabel(props: {
  htmlFor: string;
  required?: boolean;
  /** 「(선택)」 */
  note?: string;
  /** 「0 / 100」 */
  counter?: string;
  children: ReactNode;
}) {
  const { htmlFor, required = false, note, counter, children } = props;
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1 mt-4 flex items-center text-[12px] font-medium leading-5 text-sz-n-600"
    >
      {children}
      {required && <span className="ml-0.5 text-sz-danger-text">*</span>}
      {note && <span className="ml-1 font-normal text-sz-n-500">{note}</span>}
      {counter && (
        <span className="ml-auto font-normal tabular-nums">{counter}</span>
      )}
    </label>
  );
}

/** 시안 `.msel` */
export function DialogSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={MODAL_SELECT_CHEVRON_STYLE}
      className={cn(
        "h-8 w-full cursor-pointer appearance-none rounded-[6px] border border-sz-n-300 bg-white pl-2.5 pr-8 text-[13px] text-sz-n-900 outline-none hover:border-sz-n-400 focus:border-sz-accent-500 disabled:cursor-default disabled:bg-sz-n-50 disabled:text-sz-n-500",
        props.className
      )}
    />
  );
}

/** 시안 `.mta` */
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
        "block w-full resize-y rounded-[6px] border bg-white px-2.5 pb-1.5 pt-[7px] text-[13px] leading-[1.6] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500",
        isShort ? "min-h-14" : "min-h-[88px]",
        isInvalid ? "border-sz-danger-text" : "border-sz-n-300"
      )}
    />
  );
}

/** 시안 `.mhint` · `.merr` — 칸 아래 11px. 빨간 글은 형식 · 겹침 · 파일 오류에만 쓴다 */
export function DialogHint(props: {
  isInvalid?: boolean;
  children: ReactNode;
}) {
  const { isInvalid, children } = props;
  return (
    <p
      role={isInvalid ? "alert" : undefined}
      className={cn(
        "mt-1.5 text-[11px]",
        isInvalid ? "text-sz-danger-text" : "text-sz-n-500"
      )}
    >
      {children}
    </p>
  );
}

/** 시안 `.modal .sm0` — 무엇을 처리하는지 적는 회색 칸 */
export function DialogSummary(props: { children: ReactNode }) {
  return (
    <div className="mt-2.5 break-keep rounded-[6px] bg-sz-n-100 px-3 py-2.5 text-[12px] leading-[1.7] text-sz-n-700">
      {props.children}
    </div>
  );
}

/** 시안 `.mwarn` — 꼭 알아야 할 결과. 피해가 생기면 `isDanger`(붉은 바탕), 알려 주는 말이면 회색 */
export function DialogBox(props: {
  isDanger?: boolean;
  /** 붉은 칸 앞의 세모 그림 */
  hasIcon?: boolean;
  children: ReactNode;
}) {
  const { isDanger = false, hasIcon = isDanger, children } = props;
  return (
    <div
      className={cn(
        "mt-3 flex gap-2 break-keep rounded-[6px] px-3 py-2.5 text-[11px] font-medium leading-[1.6]",
        isDanger
          ? "bg-sz-danger-bg text-sz-danger-text [&_b]:!text-sz-danger-text"
          : "bg-sz-n-100 text-sz-n-700"
      )}
    >
      {hasIcon && (
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      )}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
