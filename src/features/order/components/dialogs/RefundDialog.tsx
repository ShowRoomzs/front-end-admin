import {
  ActionDialog,
  DialogBox,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import toast from "@/common/lib/toast";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { MODAL_INPUT } from "@/features/order/components/shared/filterStyle";
import { REFUND_REASONS } from "@/features/order/constants/labels";
import { useEnqueueRefund } from "@/features/order/hooks/useOrderMutations";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  OperatorRefundReason,
} from "@/features/order/types";
import { formatNumber, formatWon } from "@/features/order/utils/format";
import { useState } from "react";

const DETAIL_MAX = 500;

/** 운영자 환불 창 — 환불 대기에 넣기만 하고 돈은 환불 관리에서 나간다 */
export function RefundDialog(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
  onClose: () => void;
}) {
  const { detail, group, onClose } = props;
  const limit = detail.payment?.operatorRefundableAmount ?? 0;
  const [reason, setReason] = useState<OperatorRefundReason | "">("");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [carrierCheck, setCarrierCheck] = useState("");
  const isNotReceived = reason === "NOT_RECEIVED";
  const { mutateAsync, isPending } = useEnqueueRefund();

  const handleConfirm = async () => {
    if (!reason) return;
    try {
      await mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: group.deliveryGroupId,
        body: {
          reason,
          amount,
          detail: note.trim(),
          carrierCheckResult: isNotReceived ? carrierCheck.trim() : undefined,
        },
      });
      toast.success(`${formatWon(amount)}을 환불 대기에 넣었습니다.`);
      onClose();
    } catch {
      // 공용 알림이 이유를 띄운다. 쓴 글은 그대로 둔다
    }
  };

  return (
    <ActionDialog
      title="운영자 환불"
      confirmLabel="환불 대기에 넣기"
      canConfirm={
        reason !== "" &&
        amount > 0 &&
        note.trim() !== "" &&
        (!isNotReceived || carrierCheck.trim() !== "")
      }
      isSubmitting={isPending}
      onClose={() => !isPending && onClose()}
      onConfirm={handleConfirm}
    >
      <DialogLead>
        <b>{detail.orderNumber}</b>의 {group.brandName} 상품을 운영자 사유로
        환불합니다.
      </DialogLead>
      <DialogLabel htmlFor="refund-reason" required>
        사유
      </DialogLabel>
      <DialogSelect
        id="refund-reason"
        value={reason}
        onChange={(event) =>
          setReason(event.target.value as OperatorRefundReason | "")
        }
      >
        <option value="">선택</option>
        {REFUND_REASONS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel htmlFor="refund-amount" required>
        환불 금액
      </DialogLabel>
      <input
        id="refund-amount"
        inputMode="numeric"
        autoComplete="off"
        className={MODAL_INPUT}
        value={amount > 0 ? formatNumber(amount) : ""}
        onChange={(event) =>
          setAmount(
            Math.min(limit, Number(event.target.value.replace(/\D/g, "")))
          )
        }
      />
      <DialogHint>최대 {formatWon(limit)}</DialogHint>
      {isNotReceived && (
        <>
          <DialogLabel
            htmlFor="refund-carrier"
            required
            counter={`${carrierCheck.length} / ${DETAIL_MAX}`}
          >
            택배사 조회 결과
          </DialogLabel>
          <DialogTextarea
            id="refund-carrier"
            value={carrierCheck}
            onChange={setCarrierCheck}
            maxLength={DETAIL_MAX}
            isShort
          />
        </>
      )}
      <DialogLabel
        htmlFor="refund-detail"
        required
        counter={`${note.length} / ${DETAIL_MAX}`}
      >
        근거
      </DialogLabel>
      <DialogTextarea
        id="refund-detail"
        value={note}
        onChange={setNote}
        maxLength={DETAIL_MAX}
      />
      <DialogBox>
        환불 관리의 「처리할 일」로 넘어갑니다. 실제 환불은 환불 관리에서 다시
        확인하고 실행합니다. 이미 지급한 정산이면 브랜드의 다음 정산에서
        차감합니다.
      </DialogBox>
    </ActionDialog>
  );
}
