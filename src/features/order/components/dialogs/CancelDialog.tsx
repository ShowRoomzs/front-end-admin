import {
  ActionDialog,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DialogLead } from "@/features/order/components/shared/detailParts";
import { CANCEL_REASONS } from "@/features/order/constants/labels";
import type { CancelCommand, SellerCancelReason } from "@/features/order/types";
import { useState } from "react";
import type { ReactNode } from "react";

const MESSAGE_MAX = 300;

/** 운영자 취소 창 — 한 건과 여러 건이 함께 쓴다. 돈이 바로 나가 되돌릴 수 없다 */
export function CancelDialog(props: {
  /** 무엇을 취소하는지 */
  lead: ReactNode;
  /** 주문 목록(여러 건) */
  children?: ReactNode;
  /** 브랜드가 답이 없을 때만 고를 수 있는 사유(품절 · 배송 불가 지역 · 기타)까지 보인다 */
  hasAllReasons: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (body: CancelCommand) => void;
}) {
  const { lead, children, hasAllReasons, isSubmitting, onClose, onConfirm } =
    props;
  const [reasonCode, setReasonCode] = useState<SellerCancelReason | "">("");
  const [message, setMessage] = useState("");
  const reasons = CANCEL_REASONS.filter(
    (reason) => hasAllReasons || reason.value === "DEFECT"
  );

  return (
    <ActionDialog
      title="운영자 취소"
      confirmLabel="운영자 취소"
      isDanger
      canConfirm={reasonCode !== "" && message.trim() !== ""}
      isSubmitting={isSubmitting}
      // 돈이 나가는 요청 중에는 닫지 못한다
      onClose={() => !isSubmitting && onClose()}
      onConfirm={() =>
        reasonCode && onConfirm({ reasonCode, consumerMessage: message.trim() })
      }
    >
      <DialogLead>{lead}</DialogLead>
      {children}
      <DialogLabel htmlFor="cancel-reason" required>
        사유
      </DialogLabel>
      <DialogSelect
        id="cancel-reason"
        value={reasonCode}
        onChange={(event) =>
          setReasonCode(event.target.value as SellerCancelReason | "")
        }
      >
        <option value="">선택</option>
        {reasons.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel
        htmlFor="cancel-message"
        required
        counter={`${message.length} / ${MESSAGE_MAX}`}
      >
        소비자에게 보낼 글
      </DialogLabel>
      <DialogTextarea
        id="cancel-message"
        value={message}
        onChange={setMessage}
        maxLength={MESSAGE_MAX}
      />
    </ActionDialog>
  );
}
