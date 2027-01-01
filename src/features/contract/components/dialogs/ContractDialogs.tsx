import { ActionDialog } from "@/common/components/Dialog/ActionDialog";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import ConfirmCheck from "@/features/contract/components/shared/ConfirmCheck";
import {
  SelectField,
  TextField,
} from "@/features/contract/components/shared/ReasonFields";
import {
  REJECT_REASONS,
  TERMINATION_REASONS,
} from "@/features/contract/constants/labels";
import {
  EXPLANATION_MAX,
  TERMINATION_REJECT_NOTE_MAX,
  THREAD_PATH,
} from "@/features/contract/constants/params";
import type {
  AdminContractDetail,
  AdminContractRejectRequest,
  AdminContractTerminateRequest,
  ContractReviewRejectReason,
  ContractTerminationReasonCode,
} from "@/features/contract/types";
import { yearDateTime } from "@/features/contract/utils/datetime";
import { useState } from "react";

interface DialogProps {
  detail: AdminContractDetail;
  isSubmitting: boolean;
  onClose: () => void;
}

export function RejectDialog(
  props: DialogProps & { onConfirm: (body: AdminContractRejectRequest) => void }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const [reason, setReason] = useState<ContractReviewRejectReason | "">("");
  const [text, setText] = useState("");

  return (
    <ActionDialog
      title="검토 반려"
      confirmLabel="검토 반려"
      isDanger
      canConfirm={!!reason && !!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        reason && onConfirm({ reasonCode: reason, reasonDetail: text.trim() })
      }
    >
      <p>
        <b>{detail.contract.title}</b> 계약을 브랜드에게 돌려보냅니다.
        인플루언서에게는 알리지 않습니다.
      </p>
      <SelectField
        id="reject-reason"
        label="반려 사유"
        value={reason}
        options={REJECT_REASONS}
        onChange={setReason}
      />
      <TextField
        id="reject-text"
        label="브랜드에게 보낼 설명"
        value={text}
        maxLength={EXPLANATION_MAX}
        onChange={setText}
      />
    </ActionDialog>
  );
}

export function CreateGroupBuyDialog(
  props: DialogProps & { onConfirm: () => void }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const { contract } = detail;
  return (
    <ActionDialog
      title="공구 생성"
      confirmLabel="공구 생성"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p>
        <b>{contract.title}</b> 계약으로 공구를 만듭니다. 만든 뒤에는 서명
        시각과 문서를 바꿀 수 없습니다.
      </p>
      <dl className="my-2 grid grid-cols-[92px_minmax(0,1fr)] gap-x-2 text-[13px] leading-5">
        <dt className="text-sz-n-600">공구 기간</dt>
        <dd className="tabular-nums text-sz-n-900">
          {yearDateTime(contract.startAt)} ~ {yearDateTime(contract.endAt)}
        </dd>
      </dl>
      <p>
        공구는 준비 중으로 시작합니다. 인플루언서가 게시물을 등록하면 공구
        관리에서 오픈을 승인합니다.
      </p>
    </ActionDialog>
  );
}

export function TerminateDialog(
  props: DialogProps & {
    onConfirm: (body: AdminContractTerminateRequest) => void;
  }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const { contract, terminationRequest } = detail;
  const [reason, setReason] = useState<ContractTerminationReasonCode | "">("");
  const [text, setText] = useState("");
  const [isAgreed, setIsAgreed] = useState(false);

  return (
    <ActionDialog
      title="해지 처리"
      confirmLabel="해지 처리"
      isDanger
      canConfirm={!!reason && !!text.trim() && isAgreed}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        reason &&
        onConfirm({
          reasonCode: reason,
          explanation: text.trim(),
          counterpartyConsentConfirmed: isAgreed,
          // [해지 처리]는 공구가 시작되기 전에만 열린다(서버 `canTerminate`)
          groupBuyNotOpenedConfirmed: true,
          requestId: terminationRequest?.requestId ?? null,
        })
      }
    >
      <p>
        <b>{contract.title}</b> 계약을 해지합니다.{" "}
        {detail.groupBuy.groupBuyId !== null &&
          "만들어진 공구도 함께 종료되고, "}
        되돌릴 수 없습니다.
      </p>
      <SelectField
        id="terminate-reason"
        label="해지 사유"
        value={reason}
        options={TERMINATION_REASONS}
        onChange={setReason}
      />
      <TextField
        id="terminate-text"
        label="두 사람에게 보낼 설명"
        value={text}
        maxLength={EXPLANATION_MAX}
        onChange={setText}
      />
      <p className="mb-1 mt-4 text-[12px] font-medium leading-5 text-sz-n-600">
        상대방 동의
      </p>
      <p className="text-[13px] leading-5 text-sz-n-900">
        {terminationRequest
          ? "요청이 들어올 때 상대방에게 동의를 묻는 카드가 갔습니다. "
          : "상대방에게 동의를 먼저 확인합니다. "}
        <PanelLink to={THREAD_PATH} isNewTab>
          운영팀 채널
        </PanelLink>
      </p>
      <ConfirmCheck checked={isAgreed} onChange={setIsAgreed}>
        상대방이 동의한 것을 확인했습니다
      </ConfirmCheck>
    </ActionDialog>
  );
}

export function TerminationRejectDialog(
  props: DialogProps & { onConfirm: (note: string) => void }
) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const [text, setText] = useState("");
  return (
    <ActionDialog
      title="해지 요청 반려"
      confirmLabel="요청 반려"
      canConfirm={!!text.trim()}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => onConfirm(text.trim())}
    >
      <p>
        <b>{detail.contract.title}</b> 계약을 그대로 이어 갑니다.
        {detail.groupBuy.groupBuyId !== null && " 공구도 예정대로 열립니다."}
      </p>
      <TextField
        id="termination-reject-text"
        label="두 사람에게 보낼 사유"
        value={text}
        maxLength={TERMINATION_REJECT_NOTE_MAX}
        onChange={setText}
      />
    </ActionDialog>
  );
}
