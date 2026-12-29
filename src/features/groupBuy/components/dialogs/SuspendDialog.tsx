import {
  ActionDialog,
  DialogHint,
  DialogLabel,
} from "@/common/components/Dialog/ActionDialog";
import DateTimeInputs from "@/features/contract/components/shared/DateTimeInputs";
import {
  SelectField,
  TextField,
} from "@/features/contract/components/shared/ReasonFields";
import {
  EMPTY_DATE_TIME,
  monthDayTime,
  toDateTimeText,
  toServerComparable,
  toServerDateTime,
  type DateTimeText,
} from "@/features/contract/utils/datetime";
import {
  SuspendResult,
  type GroupBuyDialogProps,
} from "@/features/groupBuy/components/dialogs/DecisionDialogs";
import {
  CLAUSE_OPTIONS,
  EMERGENCY_OPTIONS,
  NOTICE_MAX,
} from "@/features/groupBuy/constants/params";
import { useGetNoticeOptions } from "@/features/groupBuy/hooks/useAdminGroupBuy";
import type {
  EmergencySuspensionBody,
  EmergencySuspensionReason,
  NoticeOptions,
  SuspensionNoticeBody,
  SuspensionReasonClause,
} from "@/features/groupBuy/types";
import { objectParticle } from "@/features/groupBuy/utils/view";
import { cn } from "@/lib/utils";
import { useState } from "react";

const UNAVAILABLE: Record<string, string> = {
  STATUS: "이미 중단을 예고해 고를 수 없습니다.",
  REQUEST_PENDING: "처리하지 않은 요청이 있어 고를 수 없습니다.",
  NO_WINDOW_BEFORE_END: "종료까지 3영업일이 남지 않아 고를 수 없습니다.",
};

/** 기한은 그 분의 끝까지다 — 서버 하한이 23:59:59라 :00으로 보내면 거절된다 */
const toDeadline = (text: DateTimeText) =>
  toServerDateTime(text)?.replace(/00$/, "59") ?? null;

function firstExecution(options: NoticeOptions | undefined): DateTimeText {
  const day = options?.executionDates.find(({ selectable }) => selectable);
  return day
    ? { date: day.date.replaceAll("-", "."), time: "10:00" }
    : EMPTY_DATE_TIME;
}

/** 서버가 받는 순서 — 기한 하한 ≤ 의견 제출 기한 < 중단 예정 < 공구 종료 */
function dateError(
  options: NoticeOptions,
  deadline: string,
  executeAt: string
): string | null {
  const min = toServerComparable(options.appealDeadline.min);
  const latest = toServerComparable(options.latestExecutionBefore);
  if (min && deadline < min) {
    return `의견 제출 기한은 ${monthDayTime(options.appealDeadline.min)}보다 앞설 수 없습니다`;
  }
  if (executeAt <= deadline) {
    return "중단 예정은 의견 제출 기한 뒤여야 합니다";
  }
  if (latest && executeAt >= latest) {
    return `중단 예정은 공구 종료(${monthDayTime(options.latestExecutionBefore)}) 전이어야 합니다`;
  }
  return null;
}

function ModeCard(props: {
  checked: boolean;
  disabled?: boolean;
  title: string;
  description: string;
  onSelect: () => void;
}) {
  const { checked, disabled = false, title, description, onSelect } = props;
  return (
    <label
      className={cn(
        "grid grid-cols-[16px_minmax(0,1fr)] gap-x-2.5 rounded-[8px] border px-[13px] py-[11px] text-[13px] leading-5",
        checked ? "border-sz-accent-500" : "border-sz-n-300",
        disabled ? "bg-sz-n-50 text-sz-n-500" : "cursor-pointer text-sz-n-900"
      )}
    >
      <input
        type="radio"
        name="suspend-mode"
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-0.5 size-4 accent-sz-accent-500"
      />
      <span className="break-keep">
        <b className="font-semibold">{title}</b>
        <small
          className={cn(
            "block text-[12px] leading-[18px]",
            !disabled && "text-sz-n-600"
          )}
        >
          {description}
        </small>
      </span>
    </label>
  );
}

/** 운영자 중단 — 예고하고 의견을 받은 뒤 중단하거나(제17조①), 급하면 바로 중단한다(제17조③) */
export default function SuspendDialog(
  props: GroupBuyDialogProps & {
    onNotice: (body: SuspensionNoticeBody) => void;
    onEmergency: (body: EmergencySuspensionBody) => void;
  }
) {
  const { detail, isSubmitting, onClose, onNotice, onEmergency } = props;
  const { permissions, groupBuy } = detail;
  const canAskNotice = permissions.canNoticeSuspension;
  const { data: options, isError } = useGetNoticeOptions(
    groupBuy.groupBuyId,
    canAskNotice
  );
  const canNotice = canAskNotice && options?.available !== false;
  const blockedBy =
    permissions.noticeUnavailableReason ?? options?.unavailableReason ?? "";

  const [picked, setPicked] = useState<"notice" | "emergency" | null>(null);
  const mode = canNotice ? (picked ?? "notice") : "emergency";
  const isNotice = mode === "notice";

  const [clause, setClause] = useState<SuspensionReasonClause | "">("");
  const [noticeText, setNoticeText] = useState("");
  const [emergency, setEmergency] = useState<EmergencySuspensionReason | "">(
    ""
  );
  const [emergencyText, setEmergencyText] = useState("");

  // 고치기 전에는 서버가 계산한 날짜를 보인다
  const [editedDeadline, setDeadline] = useState<DateTimeText | null>(null);
  const [editedExecution, setExecution] = useState<DateTimeText | null>(null);
  const deadlineText =
    editedDeadline ?? toDateTimeText(options?.appealDeadline.default ?? null);
  const executionText = editedExecution ?? firstExecution(options);
  const deadline = toDeadline(deadlineText);
  const executeAt = toServerDateTime(executionText);
  const error =
    options && deadline && executeAt
      ? dateError(options, deadline, executeAt)
      : null;

  const canConfirm = isNotice
    ? !!options &&
      !!clause &&
      !!noticeText.trim() &&
      !!deadline &&
      !!executeAt &&
      !error
    : permissions.canEmergencySuspend && !!emergency && !!emergencyText.trim();

  const handleConfirm = () => {
    if (!isNotice) {
      if (emergency) {
        onEmergency({ emergencyReason: emergency, body: emergencyText.trim() });
      }
      return;
    }
    if (clause && deadline && executeAt) {
      onNotice({
        clause,
        appealDeadlineAt: deadline,
        executeScheduledAt: executeAt,
        noticeBody: noticeText.trim(),
      });
    }
  };

  return (
    <ActionDialog
      title="운영자 중단"
      confirmLabel={isNotice ? "중단 예고 보내기" : "바로 중단"}
      isDanger
      canConfirm={canConfirm}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      <p>
        <b>{groupBuy.title}</b>
        {objectParticle(groupBuy.title)} 운영팀이 중단합니다.
      </p>
      <div className="mt-3.5 grid gap-2">
        <ModeCard
          checked={isNotice}
          disabled={!canNotice}
          title="중단 예고 뒤 중단"
          description={
            canNotice
              ? "중단 3영업일 전에 알리고 의견을 받습니다. 그동안 판매는 계속됩니다."
              : (UNAVAILABLE[blockedBy] ?? "지금은 고를 수 없습니다.")
          }
          onSelect={() => setPicked("notice")}
        />
        <ModeCard
          checked={!isNotice}
          disabled={!permissions.canEmergencySuspend}
          title="바로 중단(긴급)"
          description="소비자 위해, 행정 · 사법기관의 명령, 피해 급증일 때만 씁니다."
          onSelect={() => setPicked("emergency")}
        />
      </div>

      {isNotice ? (
        <>
          <SelectField
            id="suspend-clause"
            label="중단 사유"
            value={clause}
            options={CLAUSE_OPTIONS}
            onChange={setClause}
          />
          <div className="grid grid-cols-2 gap-x-3">
            <div>
              <DialogLabel htmlFor="suspend-deadline" required>
                의견 제출 기한
              </DialogLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-1.5">
                <DateTimeInputs
                  id="suspend-deadline"
                  label="의견 제출 기한"
                  disabled={!options}
                  value={deadlineText}
                  onChange={setDeadline}
                />
              </div>
            </div>
            <div>
              <DialogLabel htmlFor="suspend-execute" required>
                중단 예정
              </DialogLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-1.5">
                <DateTimeInputs
                  id="suspend-execute"
                  label="중단 예정"
                  disabled={!options}
                  value={executionText}
                  onChange={setExecution}
                />
              </div>
            </div>
          </div>
          <DialogHint isInvalid={isError || !!error}>
            {isError
              ? "고를 수 있는 날짜를 불러오지 못했습니다. 창을 닫고 다시 열어 주세요"
              : (error ??
                "의견 제출 기한은 오늘부터 3영업일 뒤, 중단은 그다음 영업일로 채워져 있습니다.")}
          </DialogHint>
          <TextField
            id="suspend-text"
            label="브랜드와 인플루언서에게 보낼 설명"
            placeholder="무엇을 고치면 철회되는지 적습니다."
            value={noticeText}
            maxLength={NOTICE_MAX}
            onChange={setNoticeText}
          />
        </>
      ) : (
        <>
          <SelectField
            id="emergency-reason"
            label="긴급 사유"
            value={emergency}
            options={EMERGENCY_OPTIONS}
            onChange={setEmergency}
          />
          <TextField
            id="emergency-text"
            label="브랜드와 인플루언서에게 보낼 설명"
            placeholder="왜 바로 멈추는지, 접수된 주문을 어떻게 처리해야 하는지 적습니다."
            value={emergencyText}
            maxLength={NOTICE_MAX}
            onChange={setEmergencyText}
          />
          <SuspendResult detail={detail} />
        </>
      )}
    </ActionDialog>
  );
}
