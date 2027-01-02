import {
  ActionDialog,
  DialogBox,
  DialogSummary,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DS_FOCUS } from "@/common/constants/dsStyle";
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
import { useId, useState } from "react";
import type { ReactNode } from "react";

/*
  회원 처리 창(시안 13 · 15 · 18 M1 ~ M4 · 520px). 사유 목록은 서버(`/reason-options`)가 준다.
  실패 이유는 공용 알림이 띄우고 창과 적던 글은 그대로 둔다.
*/

const DATE_CLASS = `h-9 w-32 rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] tabular-nums text-sz-n-900 disabled:bg-sz-n-50 ${DS_FOCUS}`;

/** 사유 고르기 — 고르기 전에는 처리 버튼이 눌리지 않는다 */
export function ReasonSelect(props: {
  label: string;
  reasons: Array<Pick<AdminReasonOption, "code" | "label">>;
  value: string;
  onChange: (code: string) => void;
}) {
  const { label, reasons, value, onChange } = props;
  const id = useId();

  return (
    <>
      <DialogLabel htmlFor={id} required>
        {label}
      </DialogLabel>
      <DialogSelect
        id={id}
        autoFocus
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">사유 선택</option>
        {reasons.map((reason) => (
          <option key={reason.code} value={reason.code}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
    </>
  );
}

function NoteField(props: {
  label: string;
  isRequired?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { label, isRequired = false, value, onChange, placeholder } = props;
  const id = useId();

  return (
    <>
      <DialogLabel
        htmlFor={id}
        required={isRequired}
        note={isRequired ? undefined : "(선택)"}
      >
        {label}
      </DialogLabel>
      <DialogTextarea
        id={id}
        maxLength={REASON_DETAIL_MAX_LENGTH}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </>
  );
}

interface ActionModalProps {
  /** 브랜드명 · 쇼룸명 · 닉네임 */
  name: string;
  isSubmitting: boolean;
  onClose: () => void;
}

/** M1 — 이용 정지. 시작은 오늘로 고정이고 끝난 다음 날 0시에 서버가 푼다 */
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
    endsOn >= today;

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
    <ActionDialog
      title="이용 정지"
      confirmLabel="이용 정지"
      isDanger
      canConfirm={canSubmit}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        selected &&
        onSubmit({
          reason: selected.code,
          reasonDetail: detail.trim() || undefined,
          endsOn,
        })
      }
    >
      <p>
        <b>{name}</b>의 계정 이용을 정지합니다.
      </p>
      {summary && <DialogSummary>{summary}</DialogSummary>}
      <ReasonSelect
        label="정지 사유"
        reasons={reasons}
        value={reason}
        onChange={setReason}
      />
      <NoteField
        label={detailLabel}
        isRequired={isDetailRequired}
        value={detail}
        onChange={setDetail}
        placeholder={detailPlaceholder}
      />
      <DialogLabel htmlFor="suspend-ends-on" required>
        정지 기간
      </DialogLabel>
      <div>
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
            id="suspend-ends-on"
            aria-label="정지 종료일"
            className={DATE_CLASS}
            min={today}
            value={endsOn}
            onChange={(event) => setEndsOn(event.target.value)}
          />
          종료 다음 날 0시에 자동 해제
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
    </ActionDialog>
  );
}

/** 정지 해제 */
export function MemberReleaseModal(
  props: ActionModalProps & {
    reasons: Array<AdminReasonOption>;
    /** 「사유 욕설·비방 · 기간 …」(소비자) */
    summary?: ReactNode;
    /** 소비자는 메모가 없다 */
    hasNote?: boolean;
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
    hasNote = true,
    result,
    onSubmit,
  } = props;
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  return (
    <ActionDialog
      title="정지 해제"
      confirmLabel="정지 해제"
      canConfirm={reason !== ""}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        onSubmit(
          hasNote ? { reason, note: note.trim() || undefined } : { reason }
        )
      }
    >
      <p>
        <b>{name}</b>의 이용 정지를 해제합니다.
      </p>
      {summary && <DialogSummary>{summary}</DialogSummary>}
      <ReasonSelect
        label="해제 사유"
        reasons={reasons}
        value={reason}
        onChange={setReason}
      />
      {hasNote && <NoteField label="메모" value={note} onChange={setNote} />}
      <DialogBox>{result}</DialogBox>
    </ActionDialog>
  );
}

/** 탈퇴 승인 — 되돌릴 수 없다. 조건은 서버가 다시 확인한다 */
export function MemberApproveModal(
  props: ActionModalProps & {
    requestedAt: string;
    dueAt: string;
    conditions: Array<WithdrawalCondition>;
    /** 승인 전에 알아야 할 것(현금영수증 미제출) — 승인을 막지는 않는다 */
    notice?: ReactNode;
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
    notice,
    warning,
    onSubmit,
  } = props;

  return (
    <ActionDialog
      title="탈퇴 승인"
      confirmLabel="탈퇴 승인"
      isDanger
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onSubmit}
    >
      <p>
        <b>{name}</b>의 탈퇴를 승인합니다.
      </p>
      <DialogSummary>
        신청 {eventDateTime(requestedAt)} · 승인 기한{" "}
        <ApprovalDue dueAt={dueAt} isPlain />
        <br />
        {conditions.map((item) => `${item.label} ${item.count}건`).join(" · ")}
      </DialogSummary>
      {notice && <DialogSummary>{notice}</DialogSummary>}
      <DialogBox isDanger hasIcon={false}>
        {warning}
      </DialogBox>
    </ActionDialog>
  );
}

/** 서버 이름이 시안(18 M3)과 다른 사유 — 모르는 사유는 서버 이름 그대로 */
const REJECT_REASON_LABEL: Record<string, string> = {
  GROUP_BUY_REMAINING: "남은 공구 있음",
  UNFINISHED_CONTRACTS: "남은 계약 있음",
  SETTLEMENT_IN_PROGRESS: "남은 정산 있음",
  DISPUTE_IN_PROGRESS: "분쟁 · 신고 처리 중",
};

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
    <ActionDialog
      title="탈퇴 반려"
      confirmLabel="반려"
      canConfirm={!!selected && (!isNoteRequired || note.trim() !== "")}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        selected &&
        onSubmit({ reason: selected.code, note: note.trim() || undefined })
      }
    >
      <p>
        <b>{name}</b>의 탈퇴 신청을 반려합니다.
      </p>
      <ReasonSelect
        label="반려 사유"
        reasons={reasons.map(({ code, label }) => ({
          code,
          label: REJECT_REASON_LABEL[code] ?? label,
        }))}
        value={reason}
        onChange={setReason}
      />
      <NoteField
        label={noteLabel}
        isRequired={isNoteRequired}
        value={note}
        onChange={setNote}
      />
      <DialogBox>{result}</DialogBox>
    </ActionDialog>
  );
}
