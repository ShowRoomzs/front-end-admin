import {
  ActionDialog,
  DialogHint,
  DialogLabel,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { DialogRadios } from "@/common/components/Dialog/DialogRadios";
import { PhotoStrip } from "@/common/components/Dialog/PhotoDialog";
import { DueLabel } from "@/common/components/Panel/DueText";
import { PanelActions } from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import { formatEventTime } from "@/common/utils/dueText";
import {
  DELETE_REASONS,
  getReasonLabel,
  REASON_DETAIL_MAX_LENGTH,
  REASON_ETC,
  REJECT_REASONS,
} from "@/features/productInquiry/constants/params";
import {
  useProductInquiryDecision,
  useProductInquiryDue,
} from "@/features/productInquiry/hooks/useProductInquiryQueries";
import type { ProductInquiryDetail } from "@/features/productInquiry/types/productInquiry";
import { useState } from "react";
import type { ReactNode } from "react";

const TEXT =
  "whitespace-pre-line break-keep text-[14px] leading-[23px] text-sz-n-900 [overflow-wrap:anywhere]";

/** 시안 07 오른쪽 — 삭제 요청 · 질문 · 브랜드 답변과 [반려][삭제]. 문의가 바뀌면 `key`로 새로 그린다 */
export default function ProductInquirySide(props: {
  inquiry: ProductInquiryDetail;
  /** 처리했거나 이미 처리된 문의 — 다음 문의를 연다 */
  onDone: (inquiryId: number) => void;
}) {
  const { inquiry, onDone } = props;
  const describeDue = useProductInquiryDue();
  const [dialog, setDialog] = useState<"delete" | "reject" | null>(null);
  const isDeleted = inquiry.exposureStatus === "DELETED";

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-5">
        <h2 className="text-[17px] font-semibold leading-6 text-sz-n-900 [overflow-wrap:anywhere]">
          {inquiry.productName}
        </h2>
        <p className="mt-0.5 text-[13px] leading-5 text-sz-n-600">
          {inquiry.brandName}
          <PanelLink
            to={`/product/list/${inquiry.productId}`}
            isNewTab
            className="ml-2.5"
          >
            상품 상세
          </PanelLink>
        </p>

        <RequestBox inquiry={inquiry} />

        <section className="mt-5 border-t border-sz-n-200 pt-[18px]">
          <p className="mb-2 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
            <b className="mr-2 text-[13px] font-semibold text-sz-n-900">
              {inquiry.writerName}
            </b>
            {[
              formatEventTime(inquiry.createdAt),
              inquiry.typeName,
              inquiry.secret ? "비밀글" : null,
            ]
              .filter(Boolean)
              .join(" · ")}
            <PanelLink
              to={`/member/list/${inquiry.userId}`}
              isNewTab
              className="ml-2"
            >
              소비자 상세
            </PanelLink>
          </p>
          <p className={TEXT}>{inquiry.content}</p>
          <PhotoStrip urls={inquiry.imageUrls} />

          {(inquiry.answerContent || !isDeleted) && (
            <div className="mt-4 rounded-[8px] bg-sz-n-100 px-4 py-3.5">
              <p className="text-[12px] leading-[18px] tabular-nums text-sz-n-600">
                <b className="mr-2 text-[13px] font-semibold text-sz-n-900">
                  {inquiry.brandName}
                </b>
                {inquiry.answerContent ? (
                  <>
                    {formatEventTime(inquiry.answeredAt)}
                    {inquiry.answerModifiedAt &&
                      ` · ${formatEventTime(inquiry.answerModifiedAt)} 고침`}
                  </>
                ) : (
                  <>
                    아직 답변하지 않음
                    {/* 삭제 요청을 검토하는 동안에는 답변 기한을 세지 않는다 */}
                    {inquiry.exposureStatus === "NORMAL" && (
                      <>
                        {" · "}
                        <DueLabel due={describeDue(inquiry.createdAt)} />
                      </>
                    )}
                  </>
                )}
              </p>
              {inquiry.answerContent && (
                <p className={`${TEXT} mt-2`}>{inquiry.answerContent}</p>
              )}
            </div>
          )}
        </section>
      </div>

      {!isDeleted && (
        <PanelActions>
          {inquiry.canReject && (
            <button
              type="button"
              className={PANEL_BTN}
              onClick={() => setDialog("reject")}
            >
              반려
            </button>
          )}
          <button
            type="button"
            className={inquiry.canReject ? PANEL_BTN_PRIMARY : PANEL_BTN}
            onClick={() => setDialog("delete")}
          >
            삭제
          </button>
        </PanelActions>
      )}
      {dialog && (
        <DecisionDialog
          kind={dialog}
          inquiry={inquiry}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            onDone(inquiry.inquiryId);
          }}
        />
      )}
    </>
  );
}

function RequestLine(props: {
  title: string;
  right: ReactNode;
  reason: string | null | undefined;
  detail: string | null;
}) {
  const { title, right, reason, detail } = props;
  return (
    <>
      <p className="mb-1.5 flex justify-between gap-3 text-[13px] font-semibold leading-5 text-sz-n-900">
        {title}
        <span className="shrink-0 text-[12px] font-normal tabular-nums text-sz-n-600">
          {right}
        </span>
      </p>
      <p className="whitespace-pre-line break-keep text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]">
        {[reason, detail].filter(Boolean).join("\n")}
      </p>
    </>
  );
}

/** 시안 `.nq` — 브랜드의 삭제 요청과 처리 결과. 요청 없이 운영자가 지웠으면 결과만 */
function RequestBox(props: { inquiry: ProductInquiryDetail }) {
  const { inquiry } = props;
  const { deleteRequest: request, processingMeta: meta } = inquiry;
  const describeDue = useProductInquiryDue();
  const isPending = inquiry.exposureStatus === "DELETE_REQUESTED";
  const isDeleted = inquiry.exposureStatus === "DELETED";

  const result = isDeleted
    ? {
        title: "삭제",
        at: meta.deletedAt,
        by: meta.processedByName,
        reason: getReasonLabel(DELETE_REASONS, null, meta.deleteReasonName),
        detail: meta.deleteReasonDetail,
      }
    : request?.rejected
      ? {
          title: "반려",
          at: request.rejectedAt,
          by: request.rejectedByName,
          reason: getReasonLabel(
            REJECT_REASONS,
            request.rejectReasonType,
            request.rejectReasonName
          ),
          detail: request.rejectReasonDetail,
        }
      : null;
  if (!request && !result) return null;

  return (
    <div className="mt-4 rounded-[8px] border border-sz-n-300 px-4 py-3.5">
      {request && (
        <>
          <RequestLine
            title={`${request.requesterBrandName}의 삭제 요청`}
            right={
              isPending ? (
                <DueLabel due={describeDue(request.requestedAt)} />
              ) : (
                formatEventTime(request.requestedAt)
              )
            }
            reason={getReasonLabel(
              DELETE_REASONS,
              request.reason,
              request.reasonName
            )}
            detail={request.detail}
          />
          {isPending && (
            <p className="mt-1 text-[12px] leading-[18px] tabular-nums text-sz-n-600">
              {formatEventTime(request.requestedAt)} 요청
            </p>
          )}
        </>
      )}
      {result && (
        <div
          className={request ? "mt-3 border-t border-sz-n-200 pt-3" : undefined}
        >
          <RequestLine
            title={result.title}
            right={[formatEventTime(result.at), result.by]
              .filter(Boolean)
              .join(" · ")}
            reason={result.reason}
            detail={result.detail}
          />
        </div>
      )}
    </div>
  );
}

/** 시안 A2 · A2-b — 삭제 · 반려 창 */
function DecisionDialog(props: {
  kind: "delete" | "reject";
  inquiry: ProductInquiryDetail;
  onClose: () => void;
  onDone: () => void;
}) {
  const { kind, inquiry, onClose, onDone } = props;
  const isDelete = kind === "delete";
  const reasons = isDelete ? DELETE_REASONS : REJECT_REASONS;
  // 삭제 창은 브랜드가 고른 사유를 미리 고른다(서버가 받는 값일 때만)
  const [reason, setReason] = useState(
    () =>
      reasons.find(
        (option) =>
          isDelete &&
          !option.isUnavailable &&
          option.value === inquiry.deleteRequest?.reason
      )?.value ?? ""
  );
  const [detail, setDetail] = useState("");
  const { mutate, isPending } = useProductInquiryDecision();
  const isDetailRequired = reason === REASON_ETC;

  const handleConfirm = () =>
    mutate(
      {
        kind,
        inquiryId: inquiry.inquiryId,
        reason,
        detail: detail.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(
            isDelete ? "문의를 삭제했습니다." : "삭제 요청을 반려했습니다."
          );
          onDone();
        },
        onError: (error) => {
          const { status, code, message } = getApiError(error);
          if (code === "INQUIRY_ALREADY_DELETED" || status === 404) {
            toast.info("이미 지운 문의입니다.");
            onDone();
            return;
          }
          if (code === "INQUIRY_DELETE_NOT_REQUESTED") {
            toast.info("다른 운영자가 먼저 처리했습니다.");
            onDone();
            return;
          }
          toast.error(
            isDelete ? "삭제하지 못했습니다." : "반려하지 못했습니다.",
            { description: message ?? "쓴 글은 그대로 있습니다." }
          );
        },
      }
    );

  return (
    <ActionDialog
      title={isDelete ? "삭제" : "반려"}
      confirmLabel={isDelete ? "삭제" : "반려"}
      isDanger={isDelete}
      canConfirm={reason !== "" && (!isDetailRequired || detail.trim() !== "")}
      isSubmitting={isPending}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      <DialogRadios
        name="product-inquiry-reason"
        label="사유"
        value={reason}
        options={reasons}
        onChange={setReason}
      />
      <DialogLabel
        htmlFor="product-inquiry-detail"
        required={isDetailRequired}
        counter={
          detail ? `${detail.length} / ${REASON_DETAIL_MAX_LENGTH}` : undefined
        }
      >
        상세 사유
      </DialogLabel>
      <DialogTextarea
        id="product-inquiry-detail"
        value={detail}
        maxLength={REASON_DETAIL_MAX_LENGTH}
        onChange={setDetail}
      />
      <DialogHint>
        {isDelete
          ? "질문과 답변이 함께 지워지고 되돌릴 수 없습니다."
          : "문의는 그대로 보입니다. 사유를 브랜드에 알립니다."}
      </DialogHint>
    </ActionDialog>
  );
}
