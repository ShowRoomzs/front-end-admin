import {
  ActionDialog,
  DialogHint,
  DialogLabel,
} from "@/common/components/Dialog/ActionDialog";
import { PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import ConfirmCheck from "@/features/contract/components/shared/ConfirmCheck";
import DateTimeInputs from "@/features/contract/components/shared/DateTimeInputs";
import {
  SelectField,
  TextField,
} from "@/features/contract/components/shared/ReasonFields";
import {
  CANCEL_REASONS,
  CANCEL_REQUEST_CHANNELS,
} from "@/features/contract/constants/labels";
import {
  EXPLANATION_MAX,
  THREAD_PATH,
} from "@/features/contract/constants/params";
import { useSendCloseConsentCard } from "@/features/contract/hooks/useAdminContractMutations";
import type {
  AdminContractCancelRequest,
  AdminContractDetail,
  ContractCancelRequestChannel,
  ContractCloseReasonCode,
} from "@/features/contract/types";
import {
  EMPTY_DATE_TIME,
  nowForServer,
  toServerDateTime,
} from "@/features/contract/utils/datetime";
import { threadPath } from "@/features/memberShared/constants/params";
import dayjs from "dayjs";
import { useState } from "react";

type Requester = AdminContractCancelRequest["requesterType"];

const REQUESTERS: Array<{ code: Requester; label: string }> = [
  { code: "SELLER", label: "브랜드" },
  { code: "CREATOR", label: "인플루언서" },
  { code: "ADMIN", label: "운영자 결정" },
];

/**
 * 운영자 취소 — 서명 대기일 때만. 요청하지 않은 쪽에 동의를 묻는 카드를 보내고 답을 확인한 뒤 취소한다.
 * 카드에는 요청한 쪽의 이름이 적힌다. 운영자 결정을 알리는 카드는 서버에 없어 이때는 보내지 못하게 막는다 —
 * 두 쪽에 나눠 보내면 서로 상대가 취소를 요청한 것처럼 보인다.
 */
export default function CancelDialog(props: {
  detail: AdminContractDetail;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (body: AdminContractCancelRequest) => void;
}) {
  const { detail, isSubmitting, onClose, onConfirm } = props;
  const { contract } = detail;
  const [requester, setRequester] = useState<Requester | "">("");
  const [reason, setReason] = useState<ContractCloseReasonCode | "">("");
  const [channel, setChannel] = useState<ContractCancelRequestChannel | "">("");
  const [requestedText, setRequestedText] = useState(EMPTY_DATE_TIME);
  const [text, setText] = useState("");
  const [isAgreed, setIsAgreed] = useState(false);
  const [isWithdrawn, setIsWithdrawn] = useState(false);

  const sendCard = useSendCloseConsentCard();
  const [sent, setSent] = useState<{
    requester: Requester;
    threadId: number;
    at: string;
  } | null>(null);
  // 요청한 쪽을 바꾸면 카드를 받을 사람도 바뀐다
  const current = sent?.requester === requester ? sent : null;

  const isByParty = requester === "SELLER" || requester === "CREATOR";
  const requestedAt = isByParty ? toServerDateTime(requestedText) : null;
  const isFuture = !!requestedAt && requestedAt > nowForServer();
  const canConfirm =
    !!requester &&
    !!reason &&
    !!text.trim() &&
    isAgreed &&
    isWithdrawn &&
    (!isByParty || (!!channel && !!requestedAt && !isFuture));

  const handleSendCard = () => {
    if (requester !== "SELLER" && requester !== "CREATOR") return;
    // 실패한 이유는 공용 알림이 띄운다
    sendCard.mutate(
      {
        contractId: contract.contractId,
        requesterType: requester,
        reasonSummary: text.trim(),
      },
      {
        onSuccess: ({ threadId }) =>
          setSent({ requester, threadId, at: dayjs().format("HH:mm") }),
      }
    );
  };

  return (
    <ActionDialog
      title="운영자 취소"
      confirmLabel="운영자 취소"
      isDanger
      canConfirm={canConfirm && !sendCard.isPending}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={() =>
        requester &&
        reason &&
        onConfirm({
          signatureRequestWithdrawn: isWithdrawn,
          reasonCode: reason,
          memo: text.trim(),
          requesterType: requester,
          requestChannel: isByParty && channel ? channel : null,
          requestedAt,
          counterpartyConsentConfirmed: isAgreed,
        })
      }
    >
      <p>
        <b>{contract.title}</b> 계약을 취소합니다. 이미 한 서명도 효력을 잃고,
        되돌릴 수 없습니다.
      </p>
      <div className="grid grid-cols-2 gap-x-3">
        <SelectField
          id="cancel-requester"
          label="요청한 쪽"
          value={requester}
          options={
            contract.creator
              ? REQUESTERS
              : REQUESTERS.filter(({ code }) => code !== "CREATOR")
          }
          onChange={setRequester}
        />
        <SelectField
          id="cancel-reason"
          label="취소 사유"
          value={reason}
          options={CANCEL_REASONS}
          onChange={setReason}
        />
        {requester !== "ADMIN" && (
          <>
            <SelectField
              id="cancel-channel"
              label="요청을 받은 곳"
              value={channel}
              options={CANCEL_REQUEST_CHANNELS}
              onChange={setChannel}
            />
            <div>
              <DialogLabel htmlFor="cancel-requested" required>
                요청 시각
              </DialogLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-1.5">
                <DateTimeInputs
                  id="cancel-requested"
                  label="요청 시각"
                  value={requestedText}
                  onChange={setRequestedText}
                />
              </div>
              {isFuture && (
                <DialogHint isInvalid>
                  요청 시각은 지금보다 앞이어야 합니다
                </DialogHint>
              )}
            </div>
          </>
        )}
      </div>
      <TextField
        id="cancel-text"
        label="두 사람에게 보낼 설명"
        value={text}
        maxLength={EXPLANATION_MAX}
        onChange={setText}
      />
      <p className="mb-1 mt-4 text-[12px] font-medium leading-5 text-sz-n-600">
        상대방 동의
      </p>
      <div className="flex items-center gap-2.5 text-[13px] leading-5 text-sz-n-900">
        <span className="flex-1 break-keep">
          {current ? (
            <>
              오늘 {current.at}에 보냈습니다.{" "}
              <PanelLink to={threadPath(current.threadId)} isNewTab>
                운영팀 채널
              </PanelLink>
            </>
          ) : requester === "ADMIN" ? (
            <>
              두 사람에게 직접 물어봅니다.{" "}
              <PanelLink to={THREAD_PATH} isNewTab>
                운영팀 채널
              </PanelLink>
            </>
          ) : (
            "상대방의 운영팀 채널로 동의를 묻는 카드를 보냅니다."
          )}
        </span>
        <button
          type="button"
          className={PANEL_BTN_SM}
          disabled={!isByParty || !text.trim() || sendCard.isPending}
          onClick={handleSendCard}
        >
          {current ? "다시 보내기" : "카드 보내기"}
        </button>
      </div>
      {!current && (
        <DialogHint>
          {requester === "ADMIN"
            ? "운영자 결정을 알리는 카드는 준비 중입니다."
            : "요청한 쪽과 설명을 적으면 보낼 수 있습니다."}
        </DialogHint>
      )}
      <ConfirmCheck checked={isAgreed} onChange={setIsAgreed}>
        상대방이 동의한 것을 확인했습니다
      </ConfirmCheck>
      <ConfirmCheck checked={isWithdrawn} onChange={setIsWithdrawn}>
        모두싸인에서 서명 요청을 취소했습니다
      </ConfirmCheck>
    </ActionDialog>
  );
}
