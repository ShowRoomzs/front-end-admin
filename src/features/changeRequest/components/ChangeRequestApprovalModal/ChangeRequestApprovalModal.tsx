import { NOTICE_WARN_CLASS } from "@/common/constants/dsStyle";
import type { ChangeRequestDetailInfo } from "@/features/changeRequest/services/changeRequestService";
import {
  getApprovalEffect,
  getHoldSentence,
} from "@/features/changeRequest/utils/guide";
import { getTypeLabel } from "@/features/changeRequest/utils/requester";
import {
  DialogHint,
  ActionDialog,
} from "@/common/components/Dialog/ActionDialog";
import { TriangleAlert } from "lucide-react";

/** 변경 요청 승인 창(시안 05 C2 · C2-b) — 「승인하면」과 같은 내용. 지급이 멈추는 승인만 노란 칸으로 알린다 */
export default function ChangeRequestApprovalModal(props: {
  detail: ChangeRequestDetailInfo;
  isSubmitting: boolean;
  onClose: () => void;
  onApprove: () => void;
}) {
  const { detail, isSubmitting, onClose, onApprove } = props;
  const hold = getHoldSentence(detail);
  const holder = detail.holderCheck?.currentHolder;
  return (
    <ActionDialog
      title="변경 요청 승인"
      confirmLabel="승인"
      width={400}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onApprove}
    >
      <p>
        <b>{detail.requester.name}</b>의 {getTypeLabel(detail.type)} 요청을
        승인하시겠습니까?
      </p>
      {hold ? (
        <div
          className={`${NOTICE_WARN_CLASS} mt-4 flex gap-2 break-keep font-medium`}
        >
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            지금 계좌가 상호{holder && `(${holder})`} 명의입니다. 인플루언서가{" "}
            {hold}
          </span>
        </div>
      ) : (
        <DialogHint>{getApprovalEffect(detail)}</DialogHint>
      )}
    </ActionDialog>
  );
}
