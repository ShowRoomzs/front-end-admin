import { HIDDEN_REJECT_REASONS } from "@/features/changeRequest/constants/params";
import { useGetChangeRequestRejectReasons } from "@/features/changeRequest/hooks/useGetChangeRequestRejectReasons";
import type { ChangeRequestDetailInfo } from "@/features/changeRequest/services/changeRequestService";
import {
  getTypeLabel,
  resolveRequester,
} from "@/features/changeRequest/utils/requester";
import {
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
  ActionDialog,
} from "@/common/components/Dialog/ActionDialog";
import { useState } from "react";

const REASON_DETAIL_MAX = 500;

/** 변경 요청 반려 창(시안 05 C1 · C1-b) — 고를 수 있는 사유는 요청마다 다르고 서버가 준다 */
export default function ChangeRequestRejectionModal(props: {
  detail: ChangeRequestDetailInfo;
  isSubmitting: boolean;
  onClose: () => void;
  onReject: (reasonType: string, reasonDetail: string) => void;
}) {
  const { detail, isSubmitting, onClose, onReject } = props;
  const [reasonType, setReasonType] = useState("");
  const [reasonDetail, setReasonDetail] = useState("");
  const {
    data: allReasons,
    isError,
    refetch,
  } = useGetChangeRequestRejectReasons(detail.type);

  const hidden = HIDDEN_REJECT_REASONS[detail.type] ?? [];
  const reasons = (allReasons ?? []).filter(
    (reason) => !hidden.includes(reason.code)
  );
  const requester = resolveRequester(detail);
  const isCreator = requester.type === "CREATOR";
  const isDetailRequired =
    reasons.find((reason) => reason.code === reasonType)?.detailRequired ??
    false;
  const isDetailMissing = isDetailRequired && reasonDetail.trim() === "";

  return (
    <ActionDialog
      title="변경 요청 반려"
      confirmLabel="반려"
      isDanger
      isSubmitting={isSubmitting}
      canConfirm={reasonType !== "" && !isDetailMissing}
      onClose={onClose}
      onConfirm={() => onReject(reasonType, reasonDetail.trim())}
    >
      <p>
        <b>{requester.name}</b>의 {getTypeLabel(detail.type)} 요청을
        반려하시겠습니까?
      </p>
      <p>
        {isCreator
          ? "사유는 쇼룸 스튜디오 알림으로 전달되고, 인플루언서는 바로 다시 요청할 수 있습니다."
          : "사유는 파트너센터 알림으로 전달되고, 브랜드는 바로 다시 요청할 수 있습니다."}
      </p>
      <DialogLabel htmlFor="change-request-reason-type" required>
        반려 사유
      </DialogLabel>
      <DialogSelect
        id="change-request-reason-type"
        value={reasonType}
        disabled={!allReasons}
        onChange={(event) => setReasonType(event.target.value)}
      >
        <option value="">
          {allReasons || isError ? "반려 사유 선택" : "불러오는 중"}
        </option>
        {reasons.map((reason) => (
          <option key={reason.code} value={reason.code}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      {isError && (
        <DialogHint isInvalid>
          반려 사유를 불러오지 못했습니다.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void refetch()}
          >
            다시 시도
          </button>
        </DialogHint>
      )}
      <DialogLabel
        htmlFor="change-request-reason-detail"
        required={isDetailRequired}
        note={isDetailRequired ? undefined : "(선택)"}
      >
        상세 사유
      </DialogLabel>
      <DialogTextarea
        id="change-request-reason-detail"
        value={reasonDetail}
        onChange={setReasonDetail}
        maxLength={REASON_DETAIL_MAX}
        isInvalid={isDetailMissing}
        placeholder="어떤 점을 고쳐 다시 요청하면 되는지 적어 주세요."
      />
      <DialogHint>
        최대 {REASON_DETAIL_MAX}자. 적은 내용이{" "}
        {isCreator ? "인플루언서" : "브랜드"}에게 그대로 보입니다.
      </DialogHint>
    </ActionDialog>
  );
}
