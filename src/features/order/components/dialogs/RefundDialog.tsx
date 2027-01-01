import {
  ActionDialog,
  DialogHint,
} from "@/common/components/Dialog/ActionDialog";
import toast from "@/common/lib/toast";
import { RefundFields } from "@/features/order/components/dialogs/RefundFields";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { useEnqueueRefund } from "@/features/order/hooks/useOrderMutations";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
} from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import {
  toRefundRequest,
  type RefundDraft,
} from "@/features/order/utils/refund";
import { useState } from "react";

/** 운영자 환불 창 — 환불 대기에 넣기만 하고 돈은 환불 관리에서 나간다 */
export function RefundDialog(props: {
  detail: AdminOrderDetail;
  group: AdminOrderGroupDetail;
  onClose: () => void;
}) {
  const { detail, group, onClose } = props;
  const limit = detail.payment?.operatorRefundableAmount ?? 0;
  const [draft, setDraft] = useState<RefundDraft>({
    reason: "",
    amount: 0,
    note: "",
    carrierCheck: "",
  });
  const body = toRefundRequest(draft);
  const { mutateAsync, isPending } = useEnqueueRefund();

  const handleConfirm = async () => {
    if (!body) return;
    try {
      await mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: group.deliveryGroupId,
        body,
      });
      toast.success(`${formatWon(body.amount)}을 환불 대기에 넣었습니다.`);
      onClose();
    } catch {
      // 공용 알림이 이유를 띄운다. 쓴 글은 그대로 둔다
    }
  };

  return (
    <ActionDialog
      title="운영자 환불"
      confirmLabel="환불 대기에 넣기"
      canConfirm={body !== null}
      isSubmitting={isPending}
      onClose={() => !isPending && onClose()}
      onConfirm={handleConfirm}
    >
      <DialogLead>
        <b>{detail.orderNumber}</b>의 <b>{group.brandName}</b> 상품을 운영자
        사유로 환불합니다.
      </DialogLead>
      <RefundFields draft={draft} limit={limit} onChange={setDraft} />
      <DialogHint>
        환불 관리의 「처리할 일」로 넘어갑니다. 실제 환불은 환불 관리에서 다시
        확인하고 실행합니다. 이미 지급한 정산이면 브랜드의 다음 정산에서
        차감합니다.
      </DialogHint>
    </ActionDialog>
  );
}
