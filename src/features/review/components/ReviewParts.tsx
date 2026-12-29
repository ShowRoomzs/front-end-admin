import type { PreviousRejection } from "@/features/review/types";
import {
  formatDateOnly,
  formatDateTimeShort,
} from "@/common/utils/formatDate";
import { REVIEW_BTN_SM } from "@/features/review/constants/style";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** 시안 `.dh` — 이름 · 신청 정보 한 줄 · 오른쪽 버튼 */
export function ReviewHead(props: {
  name: string;
  chip?: ReactNode;
  meta: ReactNode;
  actions?: ReactNode;
}) {
  const { name, chip, meta, actions } = props;
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-sz-n-200 px-6 py-4">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-[18px] font-semibold text-sz-n-900">
          <span className="min-w-0 break-words">{name}</span>
          {chip}
        </h2>
        <p className="mt-0.5 text-[12px] text-sz-n-600">{meta}</p>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  );
}

/** 시안 `.st0` — 처리한 신청의 상태 */
export function ReviewStatusChip(props: {
  tone: "approved" | "closed";
  children: ReactNode;
}) {
  const { tone, children } = props;
  return (
    <span
      className={cn(
        "inline-block rounded-[10px] px-2 text-[12px] leading-5 font-medium",
        tone === "approved"
          ? "bg-sz-success-bg text-sz-success-text"
          : "bg-sz-neutral-bg text-sz-neutral-text"
      )}
    >
      {children}
    </span>
  );
}

/** 시안 `.db` — 신청 내용. 이 칸만 스크롤된다 */
export function ReviewBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
      {children}
    </div>
  );
}

/** 시안 `.g` — 작은 제목 + 내용 */
export function ReviewSection(props: {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
}) {
  const { title, note, children } = props;
  return (
    <section>
      <h3 className="flex h-8 items-center gap-2 text-[13px] font-semibold text-sz-n-900">
        {title}
        {note && (
          <small className="text-[12px] font-normal text-sz-n-600">
            {note}
          </small>
        )}
      </h3>
      {children}
    </section>
  );
}

/** 시안 `.c2` — 두 칸. 내용 칸이 좁으면 한 칸으로 */
export function ReviewColumns({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-[18px] @[620px]:grid-cols-2">
      {children}
    </div>
  );
}

export interface ReviewField {
  label: string;
  value: ReactNode;
  /** 값 뒤 작은 회색 글자 */
  note?: ReactNode;
}

/** 시안 `.kv0` — 이름 112px + 값. 한 줄이 넘는 값은 접지 않고 줄을 바꾼다(주소가 잘리면 심사할 수 없다) */
export function ReviewFields(props: {
  fields: Array<ReviewField>;
  labelWidth?: number;
  /** 서류 옆에서 비교하는 값은 한 단계 굵게 */
  strong?: boolean;
}) {
  const { fields, labelWidth = 112, strong = false } = props;
  return (
    <dl className="text-[13px] leading-5">
      {fields.map((field) => (
        <div
          key={field.label}
          className="grid gap-x-3 border-t border-sz-n-100 py-1.5"
          style={{ gridTemplateColumns: `${labelWidth}px minmax(0, 1fr)` }}
        >
          <dt className="text-sz-n-600">{field.label}</dt>
          <dd
            className={cn(
              "min-w-0 [overflow-wrap:anywhere] text-sz-n-900",
              strong && "font-medium"
            )}
          >
            {field.value || "—"}
            {field.note && (
              <small className="ml-1.5 text-[12px] font-normal text-sz-n-600">
                {field.note}
              </small>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 시안 `.nt0` — 회색 안내 */
export function ReviewNote({ children }: { children: ReactNode }) {
  return (
    <div className="shrink-0 rounded-[6px] bg-sz-n-100 px-3 py-[9px] text-[12px] leading-[1.6] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
      {children}
    </div>
  );
}

/** 「이전 반려 1건 · 2026.06.30 첨부 서류 불량·누락 · 상세」 — 참고용이며 처리를 막지 않는다 */
export function PreviousRejectionNote(props: {
  rejections: Array<PreviousRejection> | null | undefined;
}) {
  const { rejections } = props;
  if (!rejections || rejections.length === 0) {
    return null;
  }
  const toText = (rejection: PreviousRejection) =>
    [
      `${formatDateOnly(rejection.rejectedAt)} ${rejection.reasonLabel ?? rejection.reasonType ?? "사유 없음"}`,
      rejection.reasonDetail,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <ReviewNote>
      <b>이전 반려 {rejections.length}건</b> · {toText(rejections[0])}
      {rejections.slice(1).map((rejection) => (
        <div key={rejection.applicationId}>{toText(rejection)}</div>
      ))}
    </ReviewNote>
  );
}

/** 시안 `.rs` — 반려 사유 */
export function ReviewReason(props: {
  label: ReactNode;
  reason: string;
  children?: ReactNode;
}) {
  const { label, reason, children } = props;
  return (
    <div className="shrink-0 rounded-[8px] border border-sz-n-200 px-[18px] py-3.5">
      <p className="text-[12px] text-sz-n-600">{label}</p>
      <b className="mt-0.5 block text-[15px] font-semibold text-sz-n-900">
        {reason}
      </b>
      {children && (
        <div className="mt-1.5 text-[13px] leading-[1.6] break-words whitespace-pre-wrap text-sz-n-700">
          {children}
        </div>
      )}
    </div>
  );
}

export interface ReviewHistoryItem {
  at: string | null;
  text: string;
  /** 뒤에 붙는 작은 회색 글자 */
  note?: string;
}

/** 이력이 길면 최신 3건만 보이고 나머지는 그 자리에서 펼친다(디자인 시스템 14장) */
const HISTORY_VISIBLE = 3;

/** 시안 `.hx` — 처리 이력, 최신순 */
export function ReviewHistory({ items }: { items: Array<ReviewHistoryItem> }) {
  const [isOpen, setIsOpen] = useState(false);
  const hiddenCount = items.length - HISTORY_VISIBLE;
  const visible = isOpen ? items : items.slice(0, HISTORY_VISIBLE);

  return (
    <ReviewSection title="처리 이력">
      <ul className="text-[13px] leading-5">
        {visible.map((item, index) => (
          <li
            key={index}
            className="flex gap-3 border-t border-sz-n-100 py-1.5 text-sz-n-900"
          >
            <span className="w-28 shrink-0 text-sz-n-600 tabular-nums">
              {formatDateTimeShort(item.at)}
            </span>
            <span className="min-w-0 break-words">
              {item.text}
              {item.note && (
                <small className="ml-1.5 text-[12px] text-sz-n-600">
                  {item.note}
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
      {!isOpen && hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={cn(REVIEW_BTN_SM, "mt-2")}
        >
          이전 이력 {hiddenCount}건 보기
        </button>
      )}
    </ReviewSection>
  );
}

const COPIED_MS = 1200;

/** 누르면 글자 자리에 체크가 1.2초 보였다가 돌아온다. 따로 알리지 않는다 */
export function ReviewCopyButton(props: {
  value: string;
  /** 버튼 크기 — 기본은 작은 버튼 */
  className?: string;
  children: ReactNode;
}) {
  const { value, className = REVIEW_BTN_SM, children } = props;
  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleClick = async () => {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setIsCopied(false), COPIED_MS);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(className, "relative")}
    >
      <span className={cn(isCopied && "invisible")}>{children}</span>
      {isCopied && (
        <svg
          viewBox="0 0 12 12"
          className="absolute size-3 text-sz-accent-600"
          fill="none"
          role="img"
          aria-label="복사했습니다"
        >
          <path
            d="M2 6.5 4.8 9.2 10 3.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
