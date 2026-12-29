import { CopyButton } from "@/common/components/Panel/CopyButton";
import {
  ActionDialog,
  DialogHint,
  DialogLabel,
} from "@/common/components/Dialog/ActionDialog";
import ConfirmCheck from "@/features/contract/components/shared/ConfirmCheck";
import DateTimeInputs from "@/features/contract/components/shared/DateTimeInputs";
import ModusignLink from "@/features/contract/components/shared/ModusignLink";
import type {
  AdminContractApproveRequest,
  AdminContractDetail,
} from "@/features/contract/types";
import {
  nowForServer,
  nowText,
  toDateTimeText,
  toServerComparable,
  toServerDateTime,
} from "@/features/contract/utils/datetime";
import { useState } from "react";

/** 검토 승인 — 모두싸인에서 서명 요청을 먼저 보내고, 넣은 값을 옮겨 적는다 */
export default function ApproveDialog(props: {
  detail: AdminContractDetail;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (body: AdminContractApproveRequest) => void;
}) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const { contract, review, signature } = detail;
  const [sentAt, setSentAt] = useState(nowText);
  // 서버가 준 「공구 시작 3일 전 23:59」. 이미 지났으면 비어 온다
  const [deadline, setDeadline] = useState(() =>
    toDateTimeText(signature.deadlineSuggestedAt)
  );
  const [isSent, setIsSent] = useState(false);

  const sentValue = toServerDateTime(sentAt);
  // 하루의 끝은 서버 제안값과 같은 23:59:59로 보낸다
  const deadlineValue =
    toServerDateTime(deadline)?.replace(/:59:00$/, ":59:59") ?? null;
  const requestedAt = toServerComparable(review.requestedAt) ?? "";

  let error: string | null = null;
  if (sentValue && sentValue.slice(0, 16) < requestedAt.slice(0, 16)) {
    error = "보낸 시각은 검토 요청을 받은 뒤여야 합니다";
  } else if (sentValue && sentValue > nowForServer()) {
    error = "보낸 시각은 지금보다 앞이어야 합니다";
  } else if (sentValue && deadlineValue && deadlineValue <= sentValue) {
    error = "서명 기한은 보낸 시각보다 뒤여야 합니다";
  }

  const copies = [
    { label: "브랜드", text: contract.brand.email },
    { label: "인플루언서", text: contract.creator?.email ?? null },
    {
      label: "문서 이름",
      text: `${contract.title} 계약서 (${contract.contractNumber})`,
    },
  ];

  return (
    <ActionDialog
      title="검토 승인"
      confirmLabel="검토 승인"
      canConfirm={isSent && !!sentValue && !!deadlineValue && !error}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() => {
        if (!sentValue || !deadlineValue) return;
        onConfirm({
          recipientsRegistered: true,
          documentUploaded: true,
          requestSent: true,
          // 검토 요청과 같은 분에 보냈으면 서버가 「요청 전」으로 보지 않게 맞춘다
          signatureRequestedAt:
            sentValue < requestedAt ? requestedAt : sentValue,
          signatureDeadlineAt: deadlineValue,
        });
      }}
    >
      <p>
        <b>모두싸인에서 서명 요청을 먼저 보내고</b> 승인합니다.
        <br />
        아래 값을 복사해 넣으세요. <ModusignLink />
      </p>
      <dl className="mb-1 mt-2 text-[13px]">
        {copies.map(({ label, text }) => (
          <div
            key={label}
            className="grid grid-cols-[92px_minmax(0,1fr)_auto] items-center gap-2 border-b border-sz-n-100 py-[5px]"
          >
            <dt className="text-sz-n-600">{label}</dt>
            <dd className="truncate text-sz-n-900" title={text ?? undefined}>
              {text ?? "등록된 이메일 없음"}
            </dd>
            {text && <CopyButton text={text} />}
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <DialogLabel htmlFor="approve-sent" required>
            보낸 시각
          </DialogLabel>
          <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-1.5">
            <DateTimeInputs
              id="approve-sent"
              label="보낸 시각"
              value={sentAt}
              onChange={setSentAt}
            />
          </div>
        </div>
        <div>
          <DialogLabel htmlFor="approve-deadline" required>
            서명 기한
          </DialogLabel>
          <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-1.5">
            <DateTimeInputs
              id="approve-deadline"
              label="서명 기한"
              value={deadline}
              onChange={setDeadline}
            />
          </div>
        </div>
      </div>
      {error && <DialogHint isInvalid>{error}</DialogHint>}
      <p className="mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
        {signature.deadlineSuggestedAt &&
          "서명 기한은 공구 시작 3일 전으로 채워져 있습니다. "}
        모두싸인에 넣은 기한과 같아야 하고, 지나면 계약이 자동으로 만료됩니다.
      </p>
      <ConfirmCheck checked={isSent} onChange={setIsSent}>
        계약서를 올리고 두 사람에게 서명 요청을 보냈습니다
      </ConfirmCheck>
    </ActionDialog>
  );
}
