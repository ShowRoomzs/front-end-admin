import { FOCUS_RING, LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** 시안 `.onw` — 오른쪽 칸 「지금」 섹션의 첫 줄(16px/600). 지금 무엇을 기다리는지 한 문장 */
export function NowTitle(props: { children: ReactNode }) {
  return (
    <p className="mb-1.5 break-keep text-[16px] font-semibold leading-6 text-sz-n-900">
      {props.children}
    </p>
  );
}

/**
 * 시안 `.oal` — 「운영자 처리」 줄(44px). 이름 · 하는 일 · ›. `<ul>` 대신 그냥 쌓는다.
 * 서버에 없는 처리는 `isDisabled`로 막고 `note`에 이유를 적는다.
 */
export function OperatorAction(props: {
  label: string;
  note?: ReactNode;
  isDisabled?: boolean;
  onClick: () => void;
}) {
  const { label, note, isDisabled = false, onClick } = props;
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className={cn(
        "mt-1.5 grid min-h-11 w-full grid-cols-[132px_minmax(0,1fr)_8px] items-center gap-2.5 rounded-[8px] border px-3.5 py-2 text-left",
        FOCUS_RING,
        isDisabled
          ? "cursor-not-allowed border-sz-n-200 bg-sz-n-100 text-sz-n-500"
          : "cursor-pointer border-sz-n-300 bg-white hover:border-sz-n-400 hover:bg-sz-n-50"
      )}
    >
      <span
        className={cn(
          "break-keep text-[13px] font-medium",
          !isDisabled && "text-sz-n-900"
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "break-keep text-[12px] leading-[18px]",
          !isDisabled && "text-sz-n-600"
        )}
      >
        {note}
      </span>
      <svg
        viewBox="0 0 8 12"
        className="h-3 w-2 text-sz-n-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M2 2l4 4-4 4" />
      </svg>
    </button>
  );
}

/** 시안 `.cqt` — 소비자 · 브랜드가 보낸 글. 줄바꿈을 그대로 보인다 */
export function QuoteBox(props: { children: ReactNode }) {
  return (
    <div className="whitespace-pre-line break-keep rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3.5 py-3 text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]">
      {props.children}
    </div>
  );
}

/**
 * 시안 `.stpx` — 제목 줄 오른쪽 단계(「서명 › 서류 › 완료」). 지난 단계 n-700, 지금 파랑, 남은 단계 n-500.
 * 취소 · 거절처럼 끝난 단계면 `isClosed`(파랑 대신 검정).
 */
export function StepTrail(props: {
  steps: Array<string>;
  /** 지금 단계의 순서(0부터) */
  current: number;
  isClosed?: boolean;
}) {
  const { steps, current, isClosed = false } = props;
  return (
    <ol className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[13px] leading-5">
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? "step" : undefined}
          className={cn(
            "flex items-center gap-2.5",
            index < current && "text-sz-n-700",
            index > current && "text-sz-n-500",
            index === current &&
              (isClosed
                ? "font-semibold text-sz-n-900"
                : "font-semibold text-sz-accent-600")
          )}
        >
          {index > 0 && (
            <span aria-hidden className="font-normal text-sz-n-500">
              ›
            </span>
          )}
          {step}
        </li>
      ))}
    </ol>
  );
}

/** 다른 화면으로 가는 파란 글자 — 「계약 보기 ↗」 */
export function PanelLink(props: {
  to: string;
  /** 새 탭으로 연다 */
  isNewTab?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { to, isNewTab = false, className, children } = props;
  return (
    <Link
      to={to}
      target={isNewTab ? "_blank" : undefined}
      rel={isNewTab ? "noreferrer" : undefined}
      className={cn(LINK_CLASS, className)}
    >
      {children} ↗
    </Link>
  );
}

/** 시안 `.odl` — 상세 화면 왼쪽 본문. 안에 `DetailSection`을 쌓는다 */
export function DetailBody(props: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
      {props.children}
    </div>
  );
}

/** 상세 왼쪽 섹션 — 제목 13px/600, 위아래 18 · 20, 사이 선 */
export function DetailSection(props: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const { title, note, action, children } = props;
  return (
    <section className="border-t border-sz-n-200 pb-5 pt-[18px] first:border-t-0">
      <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold leading-6 text-sz-n-900">
        {title}
        {note && (
          <small className="text-[12px] font-normal text-sz-n-600">
            {note}
          </small>
        )}
        {action && (
          <span className="ml-auto text-[12px] font-normal">{action}</span>
        )}
      </h3>
      {children}
    </section>
  );
}
