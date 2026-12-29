import {
  ModalLabel,
  ModalShell,
} from "@/common/components/ModalShell/ModalShell";
import {
  PANEL_BTN,
  PANEL_BTN_DANGER,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { DS_FOCUS } from "@/common/constants/dsStyle";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/common/constants/selectStyle";
import { ApprovalDue } from "@/features/memberShared/components/panel/MemberTasks";
import type { WithdrawalCondition } from "@/features/memberShared/components/panel/MemberSections";
import { REASON_DETAIL_MAX_LENGTH } from "@/features/memberShared/constants/params";
import type {
  AdminReasonOption,
  MemberReleasePayload,
  MemberSuspendPayload,
  MemberWithdrawalRejectPayload,
} from "@/features/memberShared/types";
import {
  eventDateTime,
  inputDateLabel,
  todayKst,
  wallDate,
} from "@/features/memberShared/utils/format";
import { useState } from "react";
import type { ReactNode } from "react";

/*
  회원 관리 처리 창(시안 13 · 15 · 18 M1 ~ M4 · 520px). 사유 목록은 서버(`/reason-options`)가 준다.
  실패 이유는 공용 알림이 띄우고 창과 적던 글은 그대로 둔다.
*/

const WIDTH = 520;
const DATE_CLASS = `h-9 w-32 rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] tabular-nums text-sz-n-900 disabled:bg-sz-n-50 ${DS_FOCUS}`;

export function ModalIntro(props: { children: ReactNode }) {
  return (
    <p className="mb-4 text-[12px] leading-[1.7] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
      {props.children}
    </p>
  );
}

/** 시안 `.sm0` · `.mwarn` — 창 안의 회색 상자, 되돌릴 수 없는 처리는 빨강 바탕 */
export function ModalBox(props: { isDanger?: boolean; children: ReactNode }) {
  return (
    <div
      className={`mt-3 break-keep rounded-[6px] px-3 py-2.5 text-[12px] leading-[1.7] ${
        props.isDanger
          ? "bg-sz-danger-bg text-sz-danger-text"
          : "bg-sz-n-100 text-sz-n-700"
      }`}
    >
      {props.children}
    </div>
  );
}

export function ModalReasonSelect(props: {
  label: string;
  reasons: Array<Pick<AdminReasonOption, "code" | "label">>;
  value: string;
  onChange: (code: string) => void;
  /** 비우면 첫 사유가 골라진 채 열린다 */
  placeholder?: string;
}) {
  const { label, reasons, value, onChange, placeholder } = props;

  return (
    <>
      <ModalLabel required>{label}</ModalLabel>
      <select
        autoFocus
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={MODAL_SELECT_CHEVRON_STYLE}
        className={`h-8 w-full cursor-pointer appearance-none rounded-[6px] border border-sz-n-300 bg-white pl-2.5 pr-[30px] text-[13px] text-sz-n-900 hover:border-sz-n-400 ${DS_FOCUS}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {reasons.map((reason) => (
          <option key={reason.code} value={reason.code}>
            {reason.label}
          </option>
        ))}
      </select>
    </>
  );
}

function ModalNote(props: {
  label: string;
  isRequired?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { label, isRequired = false, value, onChange, placeholder } = props;

  return (
    <div className="mt-4">
      <ModalLabel
        required={isRequired}
        optionalText={isRequired ? undefined : "(선택)"}
      >
        {label}
      </ModalLabel>
      <textarea
        aria-label={label}
        maxLength={REASON_DETAIL_MAX_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`block min-h-[88px] w-full resize-y rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-2 text-[13px] leading-[1.6] text-sz-n-900 placeholder:text-sz-n-500 ${DS_FOCUS}`}
      />
    </div>
  );
}

interface ActionModalProps {
  /** 브랜드명 · 쇼룸명 · 닉네임 */
  name: string;
  isSubmitting: boolean;
  onClose: () => void;
}

function ActionModal(props: {
  title: string;
  submitLabel: string;
  isDanger?: boolean;
  canSubmit: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const {
    title,
    submitLabel,
    isDanger = false,
    canSubmit,
    onClose,
    onSubmit,
    children,
  } = props;

  return (
    <ModalShell
      isOpen
      title={title}
      width={WIDTH}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            className={isDanger ? PANEL_BTN_DANGER : PANEL_BTN_PRIMARY}
            disabled={!canSubmit}
            onClick={onSubmit}
          >
            {submitLabel}
          </button>
        </>
      }
    >
      {children}
    </ModalShell>
  );
}

/** M1 — 계정 이용 정지. 시작은 오늘로 고정이고 끝난 다음 날 0시에 서버가 푼다 */
export function MemberSuspendModal(
  props: ActionModalProps & {
    reasons: Array<AdminReasonOption>;
    /** 「브랜드에 보일 상세 사유」 */
    detailLabel: string;
    detailPlaceholder?: string;
    /** 판단에 필요한 숫자 한 줄(소비자) */
    summary?: ReactNode;
    blocked: string;
    continued: string;
    /** 「브랜드 몫 지급」 · 「리워드 지급」 — 소비자는 비운다 */
    payoutLabel?: string;
    /** 지금 정지하면 잡히는 이의 신청 기한(서버 미리보기) */
    appealDeadlineAt: string | undefined;
    /** 「운영팀 채널」 · 「1:1 문의」 */
    appealChannel: string;
    onSubmit: (payload: MemberSuspendPayload) => void;
  }
) {
  const {
    name,
    isSubmitting,
    onClose,
    reasons,
    detailLabel,
    detailPlaceholder,
    summary,
    blocked,
    continued,
    payoutLabel,
    appealDeadlineAt,
    appealChannel,
    onSubmit,
  } = props;
  const [today] = useState(todayKst);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [endsOn, setEndsOn] = useState("");

  const selected = reasons.find((option) => option.code === reason);
  const isDetailRequired = selected?.detailRequired ?? false;
  const canSubmit =
    !!selected &&
    (!isDetailRequired || detail.trim() !== "") &&
    endsOn >= today &&
    !isSubmitting;

  const rows = [
    { label: "막히는 일", value: blocked },
    { label: "계속되는 일", value: continued },
    payoutLabel && {
      label: payoutLabel,
      value: !selected
        ? "사유를 고르면 표시됩니다"
        : selected.holdsPayout
          ? "멈춥니다. 정지가 풀린 다음 영업일에 지급합니다"
          : "그대로 지급합니다",
    },
    {
      label: "이의 신청",
      value: appealDeadlineAt
        ? `${wallDate(appealDeadlineAt)}까지 ${appealChannel}로 받습니다`
        : `${appealChannel}로 받습니다`,
    },
  ].filter((row) => !!row);

  return (
    <ActionModal
      title="계정 이용 정지"
      submitLabel="이용 정지"
      isDanger
      canSubmit={canSubmit}
      onClose={onClose}
      onSubmit={() =>
        selected &&
        onSubmit({
          reason: selected.code,
          reasonDetail: detail.trim() || undefined,
          endsOn,
        })
      }
    >
      <ModalIntro>
        <b>{name}</b>의 계정 이용을 정지합니다.
      </ModalIntro>
      {summary && (
        <div className="-mt-1 mb-4">
          <ModalBox>{summary}</ModalBox>
        </div>
      )}
      <ModalReasonSelect
        label="정지 사유"
        reasons={reasons}
        value={reason}
        onChange={setReason}
        placeholder="사유 선택"
      />
      <ModalNote
        label={detailLabel}
        isRequired={isDetailRequired}
        value={detail}
        onChange={setDetail}
        placeholder={detailPlaceholder}
      />
      <div className="mt-4">
        <ModalLabel required>정지 기간</ModalLabel>
        <div className="flex items-center gap-2 text-[12px] text-sz-n-600">
          <input
            aria-label="정지 시작일"
            className={DATE_CLASS}
            value={inputDateLabel(today)}
            disabled
          />
          ~
          <input
            type="date"
            aria-label="정지 종료일"
            className={DATE_CLASS}
            min={today}
            value={endsOn}
            onChange={(event) => setEndsOn(event.target.value)}
          />
          끝난 다음 날 0시에 자동 해제
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-[104px_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-[6px] bg-sz-n-100 px-3.5 py-3 text-[12px] leading-[18px]">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-sz-n-600">{row.label}</dt>
            <dd className="break-keep text-sz-n-900">{row.value}</dd>
          </div>
        ))}
      </dl>
    </ActionModal>
  );
}

/** 정지 해제 */
export function MemberReleaseModal(
  props: ActionModalProps & {
    reasons: Array<AdminReasonOption>;
    /** 「사유 욕설·비방 · 기간 …」(소비자) */
    summary?: ReactNode;
    /** 소비자는 사유를 골라야 하고 메모가 없다 */
    isReasonPicked?: boolean;
    /** 해제하면 생기는 일 */
    result: string;
    onSubmit: (payload: MemberReleasePayload) => void;
  }
) {
  const {
    name,
    isSubmitting,
    onClose,
    reasons,
    summary,
    isReasonPicked = true,
    result,
    onSubmit,
  } = props;
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const reason = picked ?? (isReasonPicked ? (reasons[0]?.code ?? "") : "");

  return (
    <ActionModal
      title="정지 해제"
      submitLabel="정지 해제"
      canSubmit={reason !== "" && !isSubmitting}
      onClose={onClose}
      onSubmit={() =>
        onSubmit(
          isReasonPicked
            ? { reason, note: note.trim() || undefined }
            : { reason }
        )
      }
    >
      <ModalIntro>
        <b>{name}</b>의 계정 이용 정지를 해제합니다.
      </ModalIntro>
      {summary && (
        <div className="-mt-1 mb-4">
          <ModalBox>{summary}</ModalBox>
        </div>
      )}
      <ModalReasonSelect
        label="해제 사유"
        reasons={reasons}
        value={reason}
        onChange={setPicked}
        placeholder={isReasonPicked ? undefined : "사유 선택"}
      />
      {isReasonPicked && (
        <ModalNote label="메모" value={note} onChange={setNote} />
      )}
      <ModalBox>{result}</ModalBox>
    </ActionModal>
  );
}

/** 탈퇴 승인 — 되돌릴 수 없다. 조건은 서버가 다시 확인한다 */
export function MemberApproveModal(
  props: ActionModalProps & {
    requestedAt: string;
    dueAt: string | null | undefined;
    conditions: Array<WithdrawalCondition>;
    warning: ReactNode;
    onSubmit: () => void;
  }
) {
  const {
    name,
    isSubmitting,
    onClose,
    requestedAt,
    dueAt,
    conditions,
    warning,
    onSubmit,
  } = props;

  return (
    <ActionModal
      title="탈퇴 승인"
      submitLabel="탈퇴 승인"
      isDanger
      canSubmit={!isSubmitting}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <ModalIntro>
        <b>{name}</b>의 탈퇴를 승인합니다.
      </ModalIntro>
      <ModalBox>
        신청 {eventDateTime(requestedAt)} · 승인 기한{" "}
        <ApprovalDue dueAt={dueAt} />
        <br />
        {conditions.map((item) => `${item.label} ${item.count}건`).join(" · ")}
      </ModalBox>
      <ModalBox isDanger>{warning}</ModalBox>
    </ActionModal>
  );
}

/** 탈퇴 반려 — 「기타」면 전달할 안내가 필수 */
export function MemberRejectModal(
  props: ActionModalProps & {
    reasons: Array<AdminReasonOption>;
    /** 「브랜드에 전달할 안내」 */
    noteLabel: string;
    result: string;
    onSubmit: (payload: MemberWithdrawalRejectPayload) => void;
  }
) {
  const { name, isSubmitting, onClose, reasons, noteLabel, result, onSubmit } =
    props;
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const selected = reasons.find((option) => option.code === reason);
  const isNoteRequired = selected?.detailRequired ?? false;

  return (
    <ActionModal
      title="탈퇴 반려"
      submitLabel="반려 처리"
      canSubmit={
        !!selected && (!isNoteRequired || note.trim() !== "") && !isSubmitting
      }
      onClose={onClose}
      onSubmit={() =>
        selected &&
        onSubmit({ reason: selected.code, note: note.trim() || undefined })
      }
    >
      <ModalIntro>
        <b>{name}</b>의 탈퇴 신청을 반려합니다.
      </ModalIntro>
      <ModalReasonSelect
        label="반려 사유"
        reasons={reasons}
        value={reason}
        onChange={setReason}
        placeholder="사유 선택"
      />
      <ModalNote
        label={noteLabel}
        isRequired={isNoteRequired}
        value={note}
        onChange={setNote}
      />
      <ModalBox>{result}</ModalBox>
    </ActionModal>
  );
}
