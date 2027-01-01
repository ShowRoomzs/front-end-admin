import {
  ActionDialog,
  DialogHint,
} from "@/common/components/Dialog/ActionDialog";
import { PhotoStrip } from "@/common/components/Dialog/PhotoDialog";
import { DueLabel } from "@/common/components/Panel/DueText";
import { QuoteBox } from "@/common/components/Panel/StatusBlocks";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useBusinessHolidays } from "@/common/hooks/useDue";
import { useDraftText } from "@/common/hooks/useDraftText";
import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import { formatEventTime } from "@/common/utils/dueText";
import BrandCheckDialog from "@/features/inquiry/components/BrandCheckDialog";
import { ANSWER_MAX_LENGTH } from "@/features/inquiry/constants/params";
import { INQUIRIES_QUERY_KEY } from "@/features/inquiry/constants/queryKey";
import {
  useBrandCheck,
  useInquiryDetail,
  useRegisterAnswer,
} from "@/features/inquiry/hooks/useInquiryQueries";
import {
  BRAND_CHECK_ENABLED,
  type BrandCheck,
  type BrandCheckMessage,
} from "@/features/inquiry/services/brandCheckService";
import type {
  InquiryDetail,
  InquiryThreadMessage,
} from "@/features/inquiry/types/inquiry";
import { getAnswerDue } from "@/features/inquiry/utils/answerDue";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

/** 시안 06 가운데 — 문의와 답변 칸. 문의가 바뀌면 `key`로 새로 그린다 */
export default function InquiryPane(props: {
  inquiry: InquiryDetail;
  /** 답변한 문의 — 다음 문의를 연다 */
  onAnswered: (inquiryId: number) => void;
  /** 다른 운영자가 먼저 답변한 문의 */
  onAlreadyAnswered: (inquiryId: number) => void;
  /** 소비자가 지운 문의 — 목록에서 뺀다 */
  onGone: (inquiryId: number) => void;
}) {
  const { inquiry, onAnswered, onAlreadyAnswered, onGone } = props;
  const { inquiryId } = inquiry;
  const queryClient = useQueryClient();
  const holidays = useBusinessHolidays();
  const { data: brandCheck } = useBrandCheck(inquiryId);
  const { refetch, isFetching } = useInquiryDetail(inquiryId);
  const { mutate: register, isPending } = useRegisterAnswer();
  const draft = useDraftText(`inquiry:${inquiryId}`);

  const [seen, setSeen] = useState(inquiry.versionAt);
  const [isEditedShown, setIsEditedShown] = useState(false);
  const [dialog, setDialog] = useState<"answer" | "brand" | null>(null);

  const isWaiting = inquiry.status === "WAITING";
  const isEdited = isWaiting && (isEditedShown || inquiry.versionAt !== seen);
  const canAnswer = draft.text.trim() !== "";

  const handleGone = () => {
    draft.clear();
    toast.info("소비자가 문의를 지웠습니다.");
    onGone(inquiryId);
  };

  /** 먼저 등록된 답변을 보여 준다 — 내가 쓰던 답변은 보내지 않는다 */
  const handleAlreadyAnswered = (operatorName: string | null) => {
    draft.clear();
    void queryClient.invalidateQueries({ queryKey: [INQUIRIES_QUERY_KEY] });
    toast.info(`${operatorName ?? "다른"} 운영자가 먼저 답변했습니다.`);
    onAlreadyAnswered(inquiryId);
  };

  /** 읽은 뒤에 소비자가 고쳤다 — 고친 글을 읽고 다시 누르게 한다 */
  const showEdited = (versionAt: string) => {
    setSeen(versionAt);
    setIsEditedShown(true);
    setDialog(null);
  };

  const handleAnswerClick = async () => {
    const result = await refetch();
    if (getApiError(result.error).status === 404) {
      handleGone();
      return;
    }
    // 다시 읽지 못했으면 서버가 등록할 때 한 번 더 확인한다
    const latest = result.isError ? inquiry : (result.data ?? inquiry);
    if (latest.status === "ANSWERED") {
      handleAlreadyAnswered(latest.operatorName);
      return;
    }
    if (latest.versionAt !== seen) {
      showEdited(latest.versionAt);
      return;
    }
    setDialog("answer");
  };

  const handleRegister = () =>
    register(
      { inquiryId, content: draft.text.trim(), readVersionAt: seen },
      {
        onSuccess: () => {
          draft.clear();
          toast.success("답변을 등록했습니다.");
          onAnswered(inquiryId);
        },
        onError: async (error) => {
          const { status, code, message } = getApiError(error);
          if (status === 404) {
            handleGone();
            return;
          }
          if (code === "INQUIRY_ALREADY_ANSWERED") {
            setDialog(null);
            const { data } = await refetch();
            handleAlreadyAnswered(data?.operatorName ?? null);
            return;
          }
          if (code === "INQUIRY_CONTENT_CHANGED") {
            const { data } = await refetch();
            showEdited(data?.versionAt ?? seen);
            return;
          }
          toast.error("답변을 등록하지 못했습니다.", {
            description: message ?? "쓴 글은 그대로 있습니다.",
          });
        },
      }
    );

  return (
    <>
      <InquiryHeader
        inquiry={inquiry}
        due={isWaiting ? getAnswerDue(inquiry, holidays, !!brandCheck) : null}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-7 pt-5">
        {inquiry.thread.map((message, index) => (
          <ThreadMessage
            key={index}
            message={message}
            editedAt={index === 0 ? inquiry.contentModifiedAt : null}
          />
        ))}
        {brandCheck && <BrandCheckBox check={brandCheck} />}
      </div>

      {isWaiting &&
        (inquiry.claimId !== null ? (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-sz-n-200 px-6 py-4 text-[13px] text-sz-n-900">
            반품을 반려한 것에 대한 이의입니다
            <Link
              to={`/order/claim/${inquiry.claimId}`}
              target="_blank"
              className={PANEL_BTN_PRIMARY}
            >
              반품·교환에서 판정 ↗
            </Link>
          </div>
        ) : (
          <div className="shrink-0 border-t border-sz-n-200 px-6 py-4">
            {isEdited && (
              <p
                role="status"
                className="mb-2.5 text-[13px] font-semibold leading-5 text-sz-warning-text"
              >
                소비자가 문의를 고쳤습니다. 다시 읽고 답변하세요
              </p>
            )}
            <textarea
              aria-label="답변"
              placeholder="답변을 입력하세요"
              value={draft.text}
              maxLength={ANSWER_MAX_LENGTH}
              onChange={(event) => draft.setText(event.target.value)}
              className="block h-[148px] w-full resize-none rounded-[6px] border border-sz-n-300 bg-white px-3 py-2.5 text-[14px] leading-[22px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
            />
            <div className="mt-2.5 flex items-center gap-2">
              <span className="mr-auto text-[12px] tabular-nums text-sz-n-600">
                {draft.text.length.toLocaleString()} /{" "}
                {ANSWER_MAX_LENGTH.toLocaleString()}
              </span>
              {inquiry.sanctionAppeal ? (
                <Link
                  to={`/member/list/${inquiry.userId}`}
                  target="_blank"
                  className={PANEL_BTN}
                >
                  정지 해제 ↗
                </Link>
              ) : (
                inquiry.orderId !== null &&
                !brandCheck && (
                  <button
                    type="button"
                    className={PANEL_BTN}
                    disabled={!BRAND_CHECK_ENABLED}
                    title={BRAND_CHECK_ENABLED ? undefined : "준비 중"}
                    onClick={() => setDialog("brand")}
                  >
                    브랜드 확인 요청
                    {!BRAND_CHECK_ENABLED && " · 준비 중"}
                  </button>
                )
              )}
              <button
                type="button"
                className={`${PANEL_BTN_PRIMARY} min-w-[92px]`}
                disabled={!canAnswer || isFetching}
                onClick={() => void handleAnswerClick()}
              >
                {inquiry.sanctionAppeal ? "정지 유지" : "답변 등록"}
              </button>
            </div>
          </div>
        ))}

      {dialog === "answer" && (
        <ActionDialog
          title={inquiry.sanctionAppeal ? "정지 유지" : "답변 등록"}
          confirmLabel={inquiry.sanctionAppeal ? "정지 유지" : "답변 등록"}
          isDanger={inquiry.sanctionAppeal}
          isSubmitting={isPending}
          onClose={() => setDialog(null)}
          onConfirm={handleRegister}
        >
          <QuoteBox>{draft.text.trim()}</QuoteBox>
          <p className="mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
            소비자에게 바로 보냅니다. 보낸 뒤에는 고치거나 지울 수 없습니다.
          </p>
          {inquiry.sanctionAppeal && (
            <DialogHint>이용 정지는 그대로 유지됩니다.</DialogHint>
          )}
        </ActionDialog>
      )}
      {dialog === "brand" && inquiry.orderId !== null && (
        <BrandCheckDialog
          inquiry={inquiry}
          orderId={inquiry.orderId}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

function InquiryHeader(props: {
  inquiry: InquiryDetail;
  due: ReturnType<typeof getAnswerDue> | null;
}) {
  const { inquiry, due } = props;
  return (
    <div className="flex min-h-[77px] shrink-0 items-center justify-between gap-3 border-b border-sz-n-200 px-6 py-4">
      <div className="min-w-0">
        <h2 className="truncate text-[17px] font-semibold leading-6 text-sz-n-900">
          {inquiry.userName}
        </h2>
        <p className="text-[12px] leading-5 tabular-nums text-sz-n-600">
          {inquiry.inquiryNumber} ·{" "}
          {inquiry.sanctionAppeal ? "이용 정지" : inquiry.typeName}
          {due && (
            <>
              {" · "}
              {due.tone === "over" ? (
                <>
                  {due.dateText} ·{" "}
                  <DueLabel due={{ text: due.text, tone: "over", date: "" }} />
                </>
              ) : (
                <DueLabel
                  due={{ text: due.dateText, tone: due.tone, date: "" }}
                />
              )}
            </>
          )}
        </p>
      </div>
      <Link
        to={`/member/list/${inquiry.userId}`}
        target="_blank"
        className={PANEL_BTN}
      >
        소비자 상세 ↗
      </Link>
    </div>
  );
}

const MESSAGE_TEXT =
  "whitespace-pre-line break-keep text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]";

/** 같은 날 고쳤으면 시각만 — 「09.17 13:30 · 15:24 고침」 */
function getEditedText(sentAt: string, editedAt: string) {
  const [sent, edited] = [formatEventTime(sentAt), formatEventTime(editedAt)];
  const isSameDay = sent.slice(0, -6) === edited.slice(0, -6);
  return `${isSameDay ? edited.slice(-5) : edited} 고침`;
}

function ThreadMessage(props: {
  message: InquiryThreadMessage;
  editedAt: string | null;
}) {
  const { message, editedAt } = props;
  const isAnswer = message.role === "OPERATOR";
  return (
    <section
      className={
        isAnswer ? "mt-4 rounded-[8px] bg-sz-n-100 px-4 py-3.5" : undefined
      }
    >
      <h3 className="mb-1.5 text-[13px] font-semibold leading-5 text-sz-n-900">
        {isAnswer ? "답변" : "문의"}
        <span className="ml-2 text-[12px] font-normal tabular-nums text-sz-n-600">
          {[
            formatEventTime(message.sentAt),
            isAnswer ? message.authorName : null,
            editedAt && getEditedText(message.sentAt, editedAt),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </h3>
      <p className={MESSAGE_TEXT}>{message.content}</p>
      <PhotoStrip urls={message.imageUrls} />
    </section>
  );
}

/** 시안 B1-b · B1-c — 브랜드에 물은 글과 답. 운영자만 본다 */
function BrandCheckBox(props: { check: BrandCheck }) {
  const { check } = props;
  return (
    <section className="mt-4 rounded-[8px] border border-sz-n-300 px-3.5 py-3">
      <h3 className="mb-1.5 flex justify-between gap-3 text-[13px] font-semibold leading-5 text-sz-n-900">
        {check.brandName}에 확인 요청
        <span className="shrink-0 text-[12px] font-normal text-sz-n-600">
          소비자에게 보이지 않음
        </span>
      </h3>
      <BrandCheckText message={check.request} />
      {check.reply && (
        <div className="mt-2.5 border-t border-sz-n-200 pt-2.5">
          <BrandCheckText message={check.reply} />
        </div>
      )}
    </section>
  );
}

function BrandCheckText(props: { message: BrandCheckMessage }) {
  const { message } = props;
  return (
    <>
      <p className="whitespace-pre-line break-keep text-[13px] leading-5 text-sz-n-900 [overflow-wrap:anywhere]">
        {message.content}
      </p>
      <p className="text-[12px] leading-5 tabular-nums text-sz-n-600">
        {message.authorName} · {formatEventTime(message.sentAt)}
      </p>
    </>
  );
}
