import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { FLink } from "@/features/contract/components/detail/Rows";
import {
  MLabel,
  MODAL_SUMMARY_CLASS,
  MODAL_TEXTAREA_CLASS,
  ModalWarn,
} from "@/features/contract/components/modals/ModalParts";
import Btn from "@/features/contract/components/shared/Btn";
import { TermRow, Terms } from "@/features/contract/components/shared/Terms";
import { TERMINATION_REJECT_NOTE_MAX } from "@/features/contract/constants/params";
import { TERMINATION_REJECT_WARN } from "@/features/contract/constants/provisional";
import type {
  AdminContractDetail,
  AdminContractTerminationRequestInfo,
} from "@/features/contract/types";
import { formatMonthDayTime } from "@/features/contract/utils/datetime";
import { useState } from "react";

interface TerminationRejectModalProps {
  detail: AdminContractDetail;
  request: AdminContractTerminationRequestInfo;
  isPending: boolean;
  onClose: () => void;
  onOpenThread?: () => void;
  onConfirm: (note: string) => void;
}

/**
 * 해지 요청 반려(12-20 Y-8) — 브랜드의 해지 요청을 검토한 뒤 계약을 유지하기로 했을 때. 시안이 없어 해지 처리(C7) ·
 * 검토 반려(C2)와 같은 구조로 만들었다. 요청만 닫히고 계약 상태는 바뀌지 않는다. 사유는 브랜드에게 그대로 보인다.
 */
export default function TerminationRejectModal(
  props: TerminationRejectModalProps
) {
  const { detail, request, isPending, onClose, onOpenThread, onConfirm } =
    props;
  const [note, setNote] = useState("");
  const canSubmit = note.trim().length > 0;

  return (
    <ModalShell
      isOpen
      title="해지 요청 반려"
      width={520}
      onClose={onClose}
      bodyClassName="max-h-[70vh] overflow-y-auto p-5 text-[12px] leading-[1.7] text-sz-n-700"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="danger"
            disabled={!canSubmit}
            isLoading={isPending}
            onClick={() => onConfirm(note.trim())}
          >
            요청 반려
          </Btn>
        </>
      }
    >
      <b className="font-semibold text-sz-n-900">{detail.contract.title}</b>(
      {detail.contract.contractNumber})의 해지 요청을 반려합니다.
      <Terms className={MODAL_SUMMARY_CLASS}>
        <TermRow label="요청" labelWidth={96} className="py-2">
          <span className="tabular-nums">
            {[request.requesterName, formatMonthDayTime(request.requestedAt)]
              .filter(Boolean)
              .join(" · ")}
          </span>{" "}
          {onOpenThread && <FLink onClick={onOpenThread}>스레드 열기 ↗</FLink>}
        </TermRow>
        <TermRow label="요청 사유" labelWidth={96} className="py-2">
          <span className="whitespace-pre-wrap break-words">
            {[request.reasonLabel, request.memo].filter(Boolean).join(" — ") ||
              "—"}
          </span>
        </TermRow>
      </Terms>
      <MLabel required>반려 사유</MLabel>
      <textarea
        className={MODAL_TEXTAREA_CLASS}
        maxLength={TERMINATION_REJECT_NOTE_MAX}
        placeholder="계약을 유지하는 이유를 적어 주세요."
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <p className="mt-1.5 flex justify-between gap-3 text-[11px] text-sz-n-500">
        <span>
          사유는 <b className="font-semibold">브랜드에게 그대로 보입니다</b> —
          내부 메모를 적지 마세요.
        </span>
        <span className="shrink-0 tabular-nums">
          {note.length} / {TERMINATION_REJECT_NOTE_MAX}
        </span>
      </p>
      <ModalWarn icon="info">{TERMINATION_REJECT_WARN}</ModalWarn>
    </ModalShell>
  );
}
