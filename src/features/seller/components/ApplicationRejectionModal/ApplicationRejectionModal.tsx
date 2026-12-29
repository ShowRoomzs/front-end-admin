import {
  DialogBox,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
  ActionDialog,
} from "@/common/components/Dialog/ActionDialog";
import { SELLER_REJECTION_REASONS } from "@/features/seller/constants/params";
import type { RejectionReason } from "@/features/seller/services/sellerService";
import { useState } from "react";

/** 입점 신청 반려 창(시안 02 C1) — 사유 필수, 「기타」면 상세 사유도 필수 */
export default function ApplicationRejectionModal(props: {
  marketName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onReject: (reasonType: RejectionReason, reasonDetail: string) => void;
}) {
  const { marketName, isSubmitting, onClose, onReject } = props;
  const [reasonType, setReasonType] = useState<RejectionReason | "">("");
  const [reasonDetail, setReasonDetail] = useState("");

  const isDetailRequired = reasonType === "OTHER";
  const isDetailMissing = isDetailRequired && reasonDetail.trim() === "";

  return (
    <ActionDialog
      title="입점 신청 반려"
      confirmLabel="반려"
      isDanger
      isSubmitting={isSubmitting}
      canConfirm={reasonType !== "" && !isDetailMissing}
      onClose={onClose}
      onConfirm={() => {
        if (reasonType !== "") {
          onReject(reasonType, reasonDetail.trim());
        }
      }}
    >
      <p>
        <b>{marketName}</b>의 입점 신청을 반려합니다. 반려 사유는 신청자에게{" "}
        <b>이메일로만</b> 전달됩니다.
      </p>
      <DialogLabel htmlFor="rejection-reason-type" required>
        반려 사유
      </DialogLabel>
      <DialogSelect
        id="rejection-reason-type"
        value={reasonType}
        onChange={(event) =>
          setReasonType(event.target.value as RejectionReason | "")
        }
      >
        <option value="">반려 사유 선택</option>
        {SELLER_REJECTION_REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      <DialogLabel
        htmlFor="rejection-reason-detail"
        required={isDetailRequired}
        note={isDetailRequired ? undefined : "(선택)"}
      >
        상세 사유
      </DialogLabel>
      <DialogTextarea
        id="rejection-reason-detail"
        value={reasonDetail}
        onChange={setReasonDetail}
        isInvalid={isDetailMissing}
        placeholder="통지 이메일에 그대로 발송됩니다. 어떤 서류를 어떻게 보완해야 하는지 적어주세요."
      />
      <DialogHint isInvalid={isDetailMissing}>
        사유를 <b>기타(직접 입력)</b>로 선택한 경우 상세 사유는 <b>필수</b>
        입니다.
      </DialogHint>
      <DialogBox isDanger>
        반려 즉시 <b>계정과 제출 정보가 파기</b>되며, 신청자는 처음부터
        회원가입을 다시 진행합니다(동일 이메일 재가입 허용).{" "}
        <b>이 처리는 되돌릴 수 없습니다.</b>
      </DialogBox>
    </ActionDialog>
  );
}
