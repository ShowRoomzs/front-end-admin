import OrderBtn from "@/features/order/components/shared/OrderBtn";
import {
  FORM_INPUT_CLASS,
  FORM_SELECT_CLASS,
  FORM_TEXTAREA_CLASS,
} from "@/features/order/components/shared/styles";
import {
  FormHint,
  FormLabel,
  FormShell,
  FormWarn,
  TargetGroupField,
} from "@/features/order/components/detail/forms/FormParts";
import { RailCard } from "@/features/order/components/detail/parts";
import { REFUND_REASONS } from "@/features/order/constants/labels";
import { MODAL_SELECT_CHEVRON_STYLE } from "@/features/order/constants/params";
import { useEnqueueRefund } from "@/features/order/hooks/useOrderMutations";
import type {
  AdminOrderDetail,
  AdminOrderGroupDetail,
  OperatorRefundReason,
} from "@/features/order/types";
import { formatWon } from "@/features/order/utils/format";
import { cn } from "@/lib/utils";
import { useState } from "react";
import toast from "@/common/lib/toast";

/**
 * 시안 B5 — 운영자 사유 환불(발송분 · 배송중 · 배송완료 · 구매확정). 이 화면은 **환불 대기 편입까지**이고
 * 집행은 환불 관리의 재확인 다이얼로그에서 한다. 서버는 항목 체크 + 수량 대신 **금액 하나**를 받고,
 * 사유는 위해성 리콜 · 구매확정 후 하자 2종이다(반려 이의 인용 · 검수 무응답은 반품·교환 화면 전용).
 * 금액 상한은 서버 `payment.operatorRefundableAmount`(취소 가능 잔액 − 아직 나가지 않은 환불)다 — 버튼
 * (`canEnqueueRefund`)과 편입 API의 409가 같은 식을 쓰므로 입력도 그 값에서 멈춘다. 결제가 없는 주문은 상한이 없다.
 */
export default function RefundForm(props: {
  detail: AdminOrderDetail;
  groups: Array<AdminOrderGroupDetail>;
  onClose: () => void;
}) {
  const { detail, groups, onClose } = props;
  const [groupId, setGroupId] = useState(groups[0]?.deliveryGroupId ?? 0);
  const [reason, setReason] = useState<OperatorRefundReason>("RECALL");
  const [amountText, setAmountText] = useState("");
  const [detailText, setDetailText] = useState("");
  const { mutateAsync, isPending } = useEnqueueRefund();

  const group = groups.find((g) => g.deliveryGroupId === groupId);
  const amount = Number(amountText);
  const limit = detail.payment?.operatorRefundableAmount ?? null;
  const settled = Boolean(group?.settlement?.confirmedAt);
  const canSubmit =
    groupId > 0 &&
    Number.isInteger(amount) &&
    amount >= 1 &&
    (limit === null || amount <= limit) &&
    detailText.trim().length > 0;

  // 상한을 넘는 입력은 상한에서 멈춘다 — 넘겨 보내면 409라 받지 않는다
  const handleAmountChange = (value: string) => {
    const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    if (limit !== null && digits && Number(digits) > limit) {
      setAmountText(String(limit));
      return;
    }
    setAmountText(digits);
  };

  const handleSubmit = async () => {
    try {
      await mutateAsync({
        orderId: detail.orderId,
        deliveryGroupId: groupId,
        body: { reason, amount, detail: detailText.trim() },
      });
      toast.success(
        "환불 대기에 편입했습니다 — 환불 관리에서 재확인 후 실행합니다"
      );
      onClose();
    } catch {
      // 잔액 초과 · 상태 변경 등은 apiInstance가 서버 문구로 알린다
    }
  };

  return (
    <RailCard
      title="운영자 사유 환불"
      action={
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer text-[11px] font-normal text-sz-n-500 hover:text-sz-n-700"
        >
          접기
        </button>
      }
    >
      <FormShell>
        <TargetGroupField
          id="refund-group"
          groups={groups}
          value={groupId}
          onChange={setGroupId}
        />

        <FormLabel required htmlFor="refund-category">
          사유 카테고리
        </FormLabel>
        <select
          id="refund-category"
          className={FORM_SELECT_CLASS}
          style={MODAL_SELECT_CHEVRON_STYLE}
          value={reason}
          onChange={(event) =>
            setReason(event.target.value as OperatorRefundReason)
          }
        >
          {REFUND_REASONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <FormLabel required htmlFor="refund-amount">
          환불 금액
        </FormLabel>
        <input
          id="refund-amount"
          inputMode="numeric"
          autoComplete="off"
          placeholder="원 단위 숫자"
          className={cn(FORM_INPUT_CLASS, "tabular-nums")}
          value={amountText}
          onChange={(event) => handleAmountChange(event.target.value)}
        />
        {limit !== null && (
          <FormHint>
            최대 {formatWon(limit)} — 결제 취소 가능 잔액에서 아직 나가지 않은
            환불을 뺀 금액
          </FormHint>
        )}

        <FormLabel required htmlFor="refund-reason">
          근거
        </FormLabel>
        <textarea
          id="refund-reason"
          maxLength={500}
          className={FORM_TEXTAREA_CLASS}
          placeholder="환불 근거를 적습니다"
          value={detailText}
          onChange={(event) => setDetailText(event.target.value)}
        />

        <FormWarn>
          {settled ? (
            <>
              이 하위주문은 <b>정산 확정</b>이라 환불되면{" "}
              <b>다음 정산에서 차감</b>됩니다(클로백).
            </>
          ) : (
            <>
              이 하위주문은 <b>정산 전</b>이라 클로백이 없습니다.
            </>
          )}{" "}
          환불은 <b>「환불 관리」에서 재확인 후 실행</b>되며 여기서는{" "}
          <b>대기 편입까지</b>입니다.
        </FormWarn>
        <OrderBtn
          variant="primary"
          block
          className="mt-[9px]"
          disabled={!canSubmit || isPending}
          onClick={handleSubmit}
        >
          환불 대기 편입
        </OrderBtn>
      </FormShell>
    </RailCard>
  );
}
