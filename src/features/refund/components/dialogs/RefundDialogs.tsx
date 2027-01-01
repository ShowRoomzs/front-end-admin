import {
  ActionDialog,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { objectParticle } from "@/common/utils/particle";
import { ACCOUNT_REASON_OPTIONS } from "@/features/refund/constants/params";
import type { RefundAccountReason } from "@/features/refund/types";
import { useState } from "react";

const VOID_MAX = 300;
const NOTE_MAX = 500;
const PG_NUMBER_MAX = 100;

interface DialogProps {
  refundNo: string;
  isSubmitting: boolean;
  onClose: () => void;
}

/** 요청이 나간 뒤에는 결과를 볼 때까지 창을 닫지 못한다 */
const guardClose = ({ isSubmitting, onClose }: DialogProps) =>
  isSubmitting ? () => undefined : onClose;

/** 「RFD-918을」 — 번호만 진하게 */
function RefundNo(props: { refundNo: string }) {
  const { refundNo } = props;
  return (
    <>
      <b>{refundNo}</b>
      {objectParticle(refundNo)}
    </>
  );
}

/** 환불 거절(M3) */
export function VoidDialog(
  props: DialogProps & { onConfirm: (reason: string) => void }
) {
  const { refundNo, isSubmitting, onConfirm } = props;
  const [reason, setReason] = useState("");
  return (
    <ActionDialog
      title="환불 거절"
      confirmLabel="환불 거절"
      isDanger
      canConfirm={reason.trim() !== ""}
      isSubmitting={isSubmitting}
      onClose={guardClose(props)}
      onConfirm={() => onConfirm(reason.trim())}
    >
      <DialogLead>
        <RefundNo refundNo={refundNo} /> 거절합니다. 돈은 나가지 않고, 사유는
        처리 이력에 남습니다. 주문은 그대로이며, 다시 환불하려면 주문 관리에서
        새로 요청합니다.
      </DialogLead>
      <DialogLabel
        htmlFor="void-reason"
        required
        counter={`${reason.length} / ${VOID_MAX}`}
      >
        사유
      </DialogLabel>
      <DialogTextarea
        id="void-reason"
        value={reason}
        onChange={setReason}
        maxLength={VOID_MAX}
      />
    </ActionDialog>
  );
}

/** 계좌 다시 요청(M6) */
export function AccountRequestDialog(
  props: DialogProps & { onConfirm: (reason: RefundAccountReason) => void }
) {
  const { refundNo, isSubmitting, onConfirm } = props;
  const [value, setValue] = useState("");
  const reason = ACCOUNT_REASON_OPTIONS.find((item) => item.value === value);
  return (
    <ActionDialog
      title="계좌 다시 요청"
      confirmLabel="다시 요청"
      canConfirm={!!reason}
      isSubmitting={isSubmitting}
      onClose={guardClose(props)}
      onConfirm={() => reason && onConfirm(reason.value)}
    >
      <DialogLead>
        <b>{refundNo}</b> 소비자에게 환불계좌를 다시 등록해 달라고 알립니다.
      </DialogLead>
      <DialogLabel htmlFor="account-reason" required>
        사유
      </DialogLabel>
      <DialogSelect
        id="account-reason"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      >
        <option value="">선택</option>
        {ACCOUNT_REASON_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </DialogSelect>
    </ActionDialog>
  );
}

/** 환불 완료 처리(M4) */
export function ManualCompleteDialog(
  props: DialogProps & {
    onConfirm: (body: { pgCancellationId?: string; note: string }) => void;
  }
) {
  const { refundNo, isSubmitting, onConfirm } = props;
  const [pgNumber, setPgNumber] = useState("");
  const [note, setNote] = useState("");
  return (
    <ActionDialog
      title="환불 완료 처리"
      confirmLabel="환불 완료 처리"
      canConfirm={note.trim() !== ""}
      isSubmitting={isSubmitting}
      onClose={guardClose(props)}
      onConfirm={() =>
        onConfirm({
          pgCancellationId: pgNumber.trim() || undefined,
          note: note.trim(),
        })
      }
    >
      <DialogLead>
        <RefundNo refundNo={refundNo} /> PG에서 이미 환불했을 때만 누릅니다.
        여기서는 돈이 나가지 않습니다. 되돌릴 수 없습니다.
      </DialogLead>
      <DialogLabel htmlFor="manual-pg" note="(선택)">
        PG 취소 번호
      </DialogLabel>
      <input
        id="manual-pg"
        autoComplete="off"
        maxLength={PG_NUMBER_MAX}
        className={MODAL_INPUT}
        value={pgNumber}
        onChange={(event) => setPgNumber(event.target.value)}
      />
      <DialogLabel
        htmlFor="manual-note"
        required
        counter={`${note.length} / ${NOTE_MAX}`}
      >
        확인한 내용
      </DialogLabel>
      <DialogTextarea
        id="manual-note"
        value={note}
        onChange={setNote}
        placeholder="예: PG 관리자 화면에서 취소 완료 상태를 확인함"
        maxLength={NOTE_MAX}
      />
    </ActionDialog>
  );
}
