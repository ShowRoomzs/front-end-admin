import { CREATOR_REJECTION_REASONS } from "@/features/creator/constants/params";
import { useGetRejectionNoticePreview } from "@/features/creator/hooks/useGetRejectionNoticePreview";
import type { CreatorRejectionReasonType } from "@/features/creator/services/creatorService";
import { canReapplyNow } from "@/features/creator/utils/reapply";
import {
  DialogBox,
  DialogHint,
  DialogLabel,
  DialogSelect,
  DialogTextarea,
  ActionDialog,
} from "@/common/components/Dialog/ActionDialog";
import { useState } from "react";

const APPLICANT_REASON_MAX = 100;

const REASON_TITLE = "반려 사유";
const REASON_PREFIX = `${REASON_TITLE}: `;

/** 메일 본문에서 사유만 갈라낸다 — 「반려 사유: …」 한 줄이거나, 「반려 사유」 다음 줄이 사유다(다음 서버) */
function toNoticeLines(body: string) {
  const lines = body.split("\n").filter((line) => line.trim() !== "");
  return lines.flatMap((line, index) => {
    if (line.startsWith(REASON_PREFIX)) {
      return [{ text: line.slice(REASON_PREFIX.length), isReason: true }];
    }
    if (line === REASON_TITLE) return [];
    return [{ text: line, isReason: lines[index - 1] === REASON_TITLE }];
  });
}

/** 입점 신청 반려 창(시안 03 C1 · C1-b) — 반려 사유는 신청자에게, 상세 사유는 내부 기록으로만 */
export default function ApplicationRejectionModal(props: {
  /** 통지 미리보기를 서버에서 받는 데 쓴다 */
  applicationId: number;
  accountId: string;
  /**
   * 「기타」의 신청자용 사유를 받는 서버인가(AF-24). 받지 않는 서버는 신청자에게 「기타」만 보내므로,
   * 칸을 그리지 않고 무엇 때문인지 남도록 상세 사유(내부 기록)를 필수로 둔다
   */
  hasApplicantReason: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onReject: (
    reasonType: CreatorRejectionReasonType,
    reasonDetail: string,
    /** 「기타」일 때만 */
    applicantReason?: string
  ) => void;
}) {
  const {
    applicationId,
    accountId,
    hasApplicantReason,
    isSubmitting,
    onClose,
    onReject,
  } = props;
  const [reasonType, setReasonType] = useState<CreatorRejectionReasonType | "">(
    ""
  );
  const [applicantReason, setApplicantReason] = useState("");
  const [reasonDetail, setReasonDetail] = useState("");
  const { data: preview, isError: isPreviewError } =
    useGetRejectionNoticePreview(applicationId, reasonType);

  const isOther = reasonType === "OTHER";
  const showsApplicantReason = isOther && hasApplicantReason;
  const isDetailRequired = isOther && !hasApplicantReason;
  const isDetailMissing = isDetailRequired && reasonDetail.trim() === "";
  const canConfirm =
    reasonType !== "" &&
    !isDetailMissing &&
    !(showsApplicantReason && applicantReason.trim() === "");

  const toNoticeReason = (label: string) =>
    showsApplicantReason ? applicantReason.trim() || "—" : label;

  return (
    <ActionDialog
      title="입점 신청 반려"
      confirmLabel="반려"
      isDanger
      isSubmitting={isSubmitting}
      canConfirm={canConfirm}
      onClose={onClose}
      onConfirm={() => {
        if (reasonType !== "") {
          onReject(
            reasonType,
            reasonDetail.trim(),
            showsApplicantReason ? applicantReason.trim() : undefined
          );
        }
      }}
    >
      <p>
        <b>@{accountId}</b>의 입점 신청을 반려합니다. 선택한 <b>반려 사유</b>는
        신청자에게 <b>이메일로 안내</b>되고, <b>상세 사유</b>는 내부 기록으로만
        남습니다.
      </p>
      <DialogLabel
        htmlFor="rejection-reason-type"
        required
        note="(신청자에게 통지)"
      >
        반려 사유
      </DialogLabel>
      <DialogSelect
        id="rejection-reason-type"
        value={reasonType}
        onChange={(event) =>
          setReasonType(event.target.value as CreatorRejectionReasonType | "")
        }
      >
        <option value="">반려 사유 선택</option>
        {CREATOR_REJECTION_REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </DialogSelect>
      {showsApplicantReason && (
        <>
          <DialogLabel htmlFor="rejection-applicant-reason" required>
            신청자에게 보낼 사유
          </DialogLabel>
          <DialogTextarea
            id="rejection-applicant-reason"
            value={applicantReason}
            onChange={setApplicantReason}
            maxLength={APPLICANT_REASON_MAX}
            isShort
          />
          <DialogHint>
            최대 {APPLICANT_REASON_MAX}자. 이메일과 로그인 화면에 「기타」 대신
            그대로 보입니다. 심사 기준이나 내부 의견은 상세 사유에 적습니다.
          </DialogHint>
        </>
      )}
      <DialogLabel
        htmlFor="rejection-reason-detail"
        required={isDetailRequired}
        note={
          isDetailRequired
            ? "(내부 기록용 · 신청자 미노출)"
            : "(선택 · 내부 기록용 · 신청자 미노출)"
        }
      >
        상세 사유
      </DialogLabel>
      <DialogTextarea
        id="rejection-reason-detail"
        value={reasonDetail}
        onChange={setReasonDetail}
        isInvalid={isDetailMissing}
        placeholder="신청자에게는 발송되지 않습니다. 내부 심사 기록·재발 방지용으로 구체적으로 남겨주세요."
      />
      {!showsApplicantReason && (
        <DialogHint isInvalid={isDetailMissing}>
          {hasApplicantReason ? (
            <>
              <b>기타</b>를 고르면 신청자에게 보낼 사유를 따로 적습니다.{" "}
            </>
          ) : (
            <>
              <b>기타</b>는 신청자에게 「기타」로만 전달되며, 상세 사유를{" "}
              <b>반드시</b> 적습니다.{" "}
            </>
          )}
          <b>허위 팔로워 의심</b>은 신청자에게 <b>「채널 운영 기준 미충족」</b>
          으로 전달하고, 내부 기록에는 원래 사유가 남습니다.
        </DialogHint>
      )}
      {reasonType !== "" && (
        // 서버가 실제로 보내는 메일 본문이다 — 화면에서 문장을 만들지 않는다
        <div className="mt-3 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5 leading-[1.75]">
          <p className="mb-1 text-[11px] text-sz-n-500">
            신청자 통지 미리보기 · 이메일
          </p>
          {preview
            ? toNoticeLines(preview.body).map(({ text, isReason }, index) => (
                <p key={index}>
                  {isReason ? (
                    <>
                      {REASON_PREFIX}
                      <b className="[overflow-wrap:anywhere]">
                        {toNoticeReason(text)}
                      </b>
                    </>
                  ) : (
                    text
                  )}
                </p>
              ))
            : isPreviewError
              ? "미리보기를 불러오지 못했습니다."
              : "불러오는 중입니다."}
        </div>
      )}
      <DialogBox isDanger>
        반려하면 이번 신청은 종료됩니다. 신청 정보는{" "}
        <b>14일 동안 보관한 뒤 파기</b>
        {preview && canReapplyNow(preview.reapplyAvailableOn) ? (
          <>
            되고, 신청자는 <b>바로 새 신청서로</b> 다시 신청할 수 있습니다.
          </>
        ) : (
          "됩니다."
        )}{" "}
        브랜드 제안 초대로 들어온 신청이면 그 제안은 「기한 지남」으로 닫힙니다.{" "}
        <b>이 처리는 되돌릴 수 없습니다.</b>
      </DialogBox>
    </ActionDialog>
  );
}
