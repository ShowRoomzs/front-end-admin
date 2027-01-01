import {
  KvList,
  KvRow,
  PanelActions,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
  PANEL_BTN_SM,
} from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { formatDateOnly } from "@/common/utils/formatDate";
import type { PreviousRejection, ReviewStatus } from "@/features/review/types";
import { cn } from "@/lib/utils";
import { Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const STATUS_LABELS: Record<Exclude<ReviewStatus, "PENDING">, string> = {
  APPROVED: "승인",
  REJECTED: "반려",
  CANCELED: "취소",
};

/** 시안 `.dh` — 이름과 처리 결과, 아래 「BRD-1071 · 09.16 14:22 신청 · 09.21까지」 한 줄 */
export function ReviewHead(props: {
  name: string;
  status: ReviewStatus;
  /** 빈 값은 빼고 「 · 」로 잇는다 */
  meta: Array<ReactNode>;
  /** 오른쪽 버튼 — 승인한 신청의 [브랜드 상세 ↗] */
  action?: ReactNode;
}) {
  const { name, status, meta, action } = props;
  return (
    <header className="flex min-h-[77px] shrink-0 items-center justify-between gap-3 border-b border-sz-n-200 px-5 py-3.5">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-semibold leading-6 text-sz-n-900">
          <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
          {status !== "PENDING" && (
            <span
              className={cn(
                "rounded-[10px] px-2 text-[12px] font-medium leading-5",
                status === "APPROVED"
                  ? "bg-sz-success-bg text-sz-success-text"
                  : "bg-sz-neutral-bg text-sz-neutral-text"
              )}
            >
              {STATUS_LABELS[status]}
            </span>
          )}
        </h2>
        <p className="mt-0.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
          {meta.filter(Boolean).map((item, index) => (
            <Fragment key={index}>
              {index > 0 && " · "}
              {item}
            </Fragment>
          ))}
        </p>
      </div>
      {action}
    </header>
  );
}

/** 승인한 신청의 회원 상세로 가는 버튼 */
export function ReviewDetailLink(props: { to: string; children: ReactNode }) {
  return (
    <Link to={props.to} className={cn(PANEL_BTN, "shrink-0")}>
      {props.children} ↗
    </Link>
  );
}

export interface ReviewField {
  label: string;
  value: ReactNode;
  /** 값 뒤 작은 회색 글자 */
  note?: ReactNode;
}

/** 시안 `.kv0` — 이름 104px + 값. 넘치는 값은 접지 않고 줄을 바꾼다(주소가 잘리면 심사할 수 없다) */
export function ReviewFields({ fields }: { fields: Array<ReviewField> }) {
  return (
    <KvList labelWidth={104}>
      {fields.map((field) => (
        <KvRow key={field.label} label={field.label}>
          {field.value || "—"}
          {field.note && (
            <small className="ml-1.5 text-[12px] text-sz-n-600">
              {field.note}
            </small>
          )}
        </KvRow>
      ))}
    </KvList>
  );
}

/** 이전 반려 — 참고용이며 처리를 막지 않는다 */
export function PreviousRejectionSection(props: {
  rejections: Array<PreviousRejection> | null | undefined;
}) {
  const { rejections } = props;
  if (!rejections || rejections.length === 0) {
    return null;
  }
  return (
    <PanelSection title="이전 반려">
      <KvList labelWidth={104}>
        {rejections.map((rejection) => (
          <KvRow
            key={rejection.applicationId}
            label={formatDateOnly(rejection.rejectedAt)}
          >
            {[
              rejection.reasonLabel ?? rejection.reasonType ?? "사유 없음",
              rejection.reasonDetail,
            ]
              .filter(Boolean)
              .join(" · ")}
          </KvRow>
        ))}
      </KvList>
    </PanelSection>
  );
}

/** 반려 사유 — 사유 14px/600, 그 아래 상세(`children`)와 작은 안내(`note`) */
export function ReviewReason(props: {
  reason: string;
  children?: ReactNode;
  note?: ReactNode;
}) {
  const { reason, children, note } = props;
  return (
    <PanelSection title="반려 사유">
      <p className="mb-1 break-keep text-[14px] font-semibold leading-[22px] text-sz-n-900">
        {reason}
      </p>
      {children && (
        <div className="whitespace-pre-wrap break-keep text-[13px] leading-5 text-sz-n-900 [overflow-wrap:anywhere]">
          {children}
        </div>
      )}
      {note && (
        <p className="mt-2 break-keep text-[12px] leading-[18px] text-sz-n-600 [&_b]:font-semibold">
          {note}
        </p>
      )}
    </PanelSection>
  );
}

export interface ReviewHistoryItem {
  at: string | null;
  text: string;
  /** 뒤에 붙는 작은 글자 */
  note?: ReactNode;
}

/** 이력이 길면 최신 3건만 보이고 나머지는 그 자리에서 펼친다(디자인 시스템 14장) */
const HISTORY_VISIBLE = 3;

/** 처리 이력(시안 `.kv0.hx0`) — 시각 | 「승인 · 김운영」, 최신순 */
export function ReviewHistory({ items }: { items: Array<ReviewHistoryItem> }) {
  const [isOpen, setIsOpen] = useState(false);
  const hiddenCount = items.length - HISTORY_VISIBLE;
  const visible = isOpen ? items : items.slice(0, HISTORY_VISIBLE);

  return (
    <PanelSection title="처리 이력">
      <KvList labelWidth={104}>
        {visible.map((item, index) => (
          <KvRow key={index} label={formatEventTime(item.at)}>
            {item.text}
            {item.note && (
              <small className="ml-1.5 text-[12px] text-sz-n-600">
                {item.note}
              </small>
            )}
          </KvRow>
        ))}
      </KvList>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`${LINK_CLASS} text-[12px]`}
        >
          {isOpen ? "접기" : `이전 이력 ${hiddenCount}건 보기`}
        </button>
      )}
    </PanelSection>
  );
}

/** 오른쪽 칸 맨 아래 [반려][승인] — 처리한 신청에는 없다 */
export function ReviewActions(props: {
  onReject: () => void;
  onApprove: () => void;
}) {
  return (
    <PanelActions>
      <button type="button" className={PANEL_BTN} onClick={props.onReject}>
        반려
      </button>
      <button
        type="button"
        className={PANEL_BTN_PRIMARY}
        onClick={props.onApprove}
      >
        승인
      </button>
    </PanelActions>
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
  const { value, className = PANEL_BTN_SM, children } = props;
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
