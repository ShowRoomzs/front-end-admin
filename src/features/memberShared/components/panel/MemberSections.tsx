import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  KvList,
  KvRow,
  PanelActions,
  PanelFooterRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import {
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { Highlight } from "@/features/consumer/components/Highlight";
import { ApprovalDue } from "@/features/memberShared/components/panel/MemberTasks";
import type { SanctionTerm } from "@/features/memberShared/types";
import {
  eventDateTime,
  suspensionPeriod,
  wallMonthDay,
} from "@/features/memberShared/utils/format";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** 시안 `.why` — 표 아래 13px 설명 */
export function SideNote(props: { children: ReactNode }) {
  return (
    <p className="mt-1.5 whitespace-pre-line break-keep text-[13px] leading-5 text-sz-n-700 [overflow-wrap:anywhere]">
      {props.children}
    </p>
  );
}

/** 값 옆 12px 회색 */
export function Sub(props: { children: ReactNode }) {
  return (
    <small className="ml-1 text-[12px] text-sz-n-600">{props.children}</small>
  );
}

/** 이용 정지 칸 — 해제는 맨 아래 버튼 줄(`MemberActions`)에서 한다 */
export function SuspensionSection(props: {
  reasonLabel: string | null;
  reasonDetail: string | null;
  suspendedAt: string;
  term: Pick<SanctionTerm, "endsOn" | "autoReleaseAt"> | null;
  /** 기간 아래에 더할 `KvRow` */
  children?: ReactNode;
  /** 「운영팀 채널 ↗」 · 「이의 신청 보기 ↗」 */
  link?: { label: string; to: string };
  /** 상세 화면 — 이름 칸 116 */
  isFull?: boolean;
}) {
  const {
    reasonLabel,
    reasonDetail,
    suspendedAt,
    term,
    children,
    link,
    isFull = false,
  } = props;

  return (
    <PanelSection title="이용 정지">
      <KvList labelWidth={isFull ? 116 : 92}>
        <KvRow label="사유">{reasonLabel ?? "—"}</KvRow>
        <KvRow label="기간">
          {suspensionPeriod(suspendedAt, term)}
          {term?.autoReleaseAt && (
            <Sub>{wallMonthDay(term.autoReleaseAt)} 0시 자동 해제</Sub>
          )}
        </KvRow>
        {children}
      </KvList>
      {reasonDetail && <SideNote>{reasonDetail}</SideNote>}
      {link && (
        <Link to={link.to} className={`${PANEL_BTN} mt-3`}>
          {link.label} ↗
        </Link>
      )}
    </PanelSection>
  );
}

/** 탈퇴 조건 하나 — `short`는 요약의 「공구」, `label`은 승인 창의 「남은 공구」 */
export interface WithdrawalCondition {
  short: string;
  label: string;
  count: number;
}

/** 「공구 · 계약 · 주문 · 정산 모두 0건」, 남아 있으면 남은 것만 「공구 1건 · 정산 2건」 */
function conditionText(conditions: Array<WithdrawalCondition>) {
  const left = conditions.filter((item) => item.count > 0);
  return left.length === 0
    ? `${conditions.map((item) => item.short).join(" · ")} 모두 0건`
    : left.map((item) => `${item.short} ${item.count}건`).join(" · ");
}

/** 탈퇴 신청 칸 — 상세에서는 「지금」. 승인 · 반려는 맨 아래 버튼 줄(`MemberActions`)에서 한다 */
export function WithdrawalSection(props: {
  requestedAt: string;
  dueAt: string;
  reason: string | null;
  conditions: Array<WithdrawalCondition>;
  /** 더할 `KvRow`(현금영수증) */
  children?: ReactNode;
  /** 「승인하면 연결된 인플루언서 3명과의 연결도 종료됩니다.」 */
  note?: string;
  isFull?: boolean;
}) {
  const {
    requestedAt,
    dueAt,
    reason,
    conditions,
    children,
    note,
    isFull = false,
  } = props;

  return (
    <PanelSection title={isFull ? "지금" : "탈퇴 신청"}>
      {isFull && <NowTitle>탈퇴 신청</NowTitle>}
      <KvList labelWidth={isFull ? 116 : 92}>
        <KvRow label="신청일">{eventDateTime(requestedAt)}</KvRow>
        <KvRow label="승인 기한">
          <ApprovalDue dueAt={dueAt} />
        </KvRow>
        <KvRow label="사유">{reason || "적지 않음"}</KvRow>
        <KvRow label="남은 거래">{conditionText(conditions)}</KvRow>
        {children}
      </KvList>
      {note && <SideNote>{note}</SideNote>}
    </PanelSection>
  );
}

/**
 * 오른쪽 칸 맨 아래 버튼 줄. 결정할 일(탈퇴 신청 · 과세유형 확인)이 있으면 오른쪽에 그 버튼,
 * [이용 정지] · [정지 해제]는 왼쪽으로 물러난다. 할 수 있는 일이 없으면 줄도 없다.
 */
export function MemberActions(props: {
  /** 목록 요약에서는 비운다 — 정지는 상세에서만 한다 */
  onSuspend?: () => void;
  onRelease?: () => void;
  withdrawal?: {
    conditions: Array<WithdrawalCondition>;
    isLocked?: boolean;
    onApprove: () => void;
    onReject: () => void;
  };
  /** 탈퇴 신청이 없을 때의 결정 버튼 */
  decision?: ReactNode;
  /** 상세 화면 — 「계정 관리」 */
  isFull?: boolean;
}) {
  const { onSuspend, onRelease, withdrawal, decision, isFull = false } = props;
  const account = onRelease
    ? { label: "정지 해제", onClick: onRelease }
    : onSuspend && { label: "이용 정지", onClick: onSuspend };
  const accountButton = account && (
    <button type="button" className={PANEL_BTN} onClick={account.onClick}>
      {account.label}
    </button>
  );

  if (withdrawal) {
    const { conditions, isLocked = false, onApprove, onReject } = withdrawal;
    // 남은 거래가 있으면 서버가 승인을 막으므로 버튼도 잠근다
    const isMet = conditions.every((item) => item.count === 0);
    return (
      <PanelActions left={accountButton}>
        <button
          type="button"
          className={PANEL_BTN}
          disabled={isLocked}
          onClick={onReject}
        >
          탈퇴 반려
        </button>
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={isLocked || !isMet}
          title={isMet ? undefined : "남은 거래가 끝나야 승인할 수 있습니다"}
          onClick={onApprove}
        >
          탈퇴 승인
        </button>
      </PanelActions>
    );
  }
  if (decision) {
    return <PanelActions left={accountButton}>{decision}</PanelActions>;
  }
  if (!accountButton) return null;
  return isFull ? (
    <PanelFooterRow label="계정 관리">{accountButton}</PanelFooterRow>
  ) : (
    <PanelActions>{accountButton}</PanelActions>
  );
}

/** 시안 `.ct` — 담당자 · 연락처. 전화가 오면 번호부터 보이게 16px */
export function ContactSection(props: {
  title: string;
  name: string | null;
  lastLoginAt: string | null;
  phone: string | null;
  /** 번호로 찾았으면 맞은 숫자를 파랗게 */
  keyword?: string;
  /** 가운데를 가린 값이면 복사해도 쓸 수 없어 [복사]를 두지 않는다 */
  isMasked?: boolean;
  email: string | null;
  children?: ReactNode;
}) {
  const { title, name, lastLoginAt, phone, isMasked, email, children } = props;
  const { keyword = "" } = props;

  return (
    <PanelSection title={title}>
      <div className="grid gap-0.5 text-[13px] leading-[22px]">
        <span>
          <b className="font-semibold">{name ?? "이름 없음"}</b>
          <Sub>
            {lastLoginAt
              ? `최근 접속 ${formatEventTime(lastLoginAt)}`
              : "접속 기록 없음"}
          </Sub>
        </span>
        {phone && (
          <span>
            <b className="text-[16px] font-semibold tabular-nums">
              <Highlight text={phone} keyword={keyword} />
            </b>
            {!isMasked && <CopyButton text={phone} />}
          </span>
        )}
        {email && (
          <span className="[overflow-wrap:anywhere]">
            {email}
            <CopyButton text={email} />
          </span>
        )}
        {children}
      </div>
    </PanelSection>
  );
}

/** 「운영팀 채널 ↗ — 마지막 메시지 08.14 11:32 · 답하지 않음」(AJ-23) */
export function ChannelRow(props: {
  to: string;
  lastMessageAt?: string | null;
  unread?: number;
}) {
  const { to, lastMessageAt, unread = 0 } = props;

  return (
    <span className="flex items-baseline justify-between gap-3">
      <Link to={to} className={LINK_CLASS}>
        운영팀 채널 ↗
      </Link>
      {lastMessageAt !== undefined && (
        <small className="text-[12px] tabular-nums text-sz-n-600">
          {lastMessageAt
            ? `마지막 메시지 ${formatEventTime(lastMessageAt)}`
            : "주고받은 메시지 없음"}
          {unread > 0 && " · 답하지 않음"}
        </small>
      )}
    </span>
  );
}

export interface MemberFact {
  label: string;
  value: string;
  sub?: ReactNode;
}

/** 시안 `.n4` — 요약 맨 아래 숫자 네 칸 */
export function FactSection(props: { facts: Array<MemberFact> }) {
  return (
    <section className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-sz-n-200 pb-3.5 pt-3 first:border-t-0">
      {props.facts.map((fact) => (
        <p
          key={fact.label}
          className="text-[12px] leading-[18px] text-sz-n-600"
        >
          {fact.label}
          <b className="block text-[14px] font-semibold leading-[22px] tabular-nums text-sz-n-900">
            {fact.value}
            {fact.sub}
          </b>
        </p>
      ))}
    </section>
  );
}
