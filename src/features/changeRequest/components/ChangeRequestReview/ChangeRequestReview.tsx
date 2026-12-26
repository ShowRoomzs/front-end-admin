import { formatDateTimeShort } from "@/common/utils/formatDate";
import ChangeRequestApprovalModal from "@/features/changeRequest/components/ChangeRequestApprovalModal/ChangeRequestApprovalModal";
import ChangeRequestRejectionModal from "@/features/changeRequest/components/ChangeRequestRejectionModal/ChangeRequestRejectionModal";
import EvidenceViewer, {
  HometaxLink,
} from "@/features/changeRequest/components/ChangeRequestReview/EvidenceViewer";
import {
  CHANGE_REQUESTER_DETAIL_PATHS,
  CHANGE_REQUESTER_LABELS,
} from "@/features/changeRequest/constants/params";
import {
  CHANGE_REQUEST_DETAIL_QUERY_KEY,
  CHANGE_REQUEST_LIST_QUERY_KEY,
  CHANGE_REQUEST_SUMMARY_QUERY_KEY,
} from "@/features/changeRequest/constants/queryKey";
import { useGetOtherPendingRequests } from "@/features/changeRequest/hooks/useGetOtherPendingRequests";
import {
  changeRequestService,
  type ChangeRequestDetailInfo,
  type ChangeRequestStatus,
} from "@/features/changeRequest/services/changeRequestService";
import {
  getApprovalEffect,
  getChecks,
  needsHometax,
} from "@/features/changeRequest/utils/guide";
import {
  getTypeLabel,
  resolveRequester,
} from "@/features/changeRequest/utils/requester";
import {
  getBusinessNumber,
  getChangedValues,
  getKeptValues,
} from "@/features/changeRequest/utils/values";
import { DeadlineText } from "@/features/review/components/ReviewList";
import {
  ReviewCopyButton,
  ReviewFields,
  ReviewHead,
  ReviewHistory,
  ReviewReason,
  ReviewStatusChip,
  type ReviewHistoryItem,
} from "@/features/review/components/ReviewParts";
import {
  REVIEW_BTN_DANGER,
  REVIEW_BTN_PRIMARY,
  REVIEW_BTN_SM,
  REVIEW_LINK,
} from "@/features/review/constants/style";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import { useReviewProcess } from "@/features/review/hooks/useReviewProcess";
import type { ReviewTab } from "@/features/review/types";
import type { ReviewDeadline } from "@/features/review/utils/deadline";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** 이미 처리됐거나 취소된 요청 — 백엔드 AdminChangeRequestService.approve · reject */
const STALE_CODES = ["CHANGE_REQUEST_NOT_PENDING"];

const STATUS_LABELS: Record<Exclude<ChangeRequestStatus, "PENDING">, string> = {
  APPROVED: "승인",
  REJECTED: "반려",
  CANCELED: "취소",
};

const VALUE_TITLES: Record<ChangeRequestStatus, string> = {
  PENDING: "바뀌는 값",
  APPROVED: "바뀐 값",
  REJECTED: "요청한 값",
  CANCELED: "요청한 값",
};

function toHistory(detail: ChangeRequestDetailInfo): Array<ReviewHistoryItem> {
  return detail.history
    .map((item) => ({
      at: item.occurredAt,
      text:
        item.event === "REQUESTED"
          ? "요청 접수"
          : `${STATUS_LABELS[item.event] ?? item.event} · ${item.actorLabel}`,
    }))
    .reverse();
}

/** 시안 `.rt section` — 오른쪽 칸의 한 묶음 */
function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="border-t border-sz-n-200 pt-3.5 pb-[18px] first:border-t-0 first:pt-0">
      {title && (
        <h3 className="mb-1 text-[13px] leading-6 font-semibold text-sz-n-900">
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

/** 오른쪽 요청 내용 — 요청 하나. 서류와 바뀌는 값을 나란히 둔다 */
export default function ChangeRequestReview(props: {
  detail: ChangeRequestDetailInfo;
  deadline: ReviewDeadline | null;
  tab: ReviewTab;
  pendingIds: Array<number>;
  removePending: (id: number) => Promise<void>;
  navigation: ReturnType<typeof useReviewNavigation>;
}) {
  const { detail, deadline, tab, pendingIds, removePending, navigation } =
    props;
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const others = useGetOtherPendingRequests(detail);

  const { isSubmitting, process } = useReviewProcess({
    id: detail.requestId,
    tab,
    pendingIds,
    removePending,
    navigation,
    queryKeys: [
      CHANGE_REQUEST_LIST_QUERY_KEY,
      CHANGE_REQUEST_DETAIL_QUERY_KEY,
      CHANGE_REQUEST_SUMMARY_QUERY_KEY,
    ],
    staleCodes: STALE_CODES,
    // 서버 코드가 하나라 요청한 쪽이 취소한 것인지는 다시 읽어 가른다
    getStaleMessage: async () => {
      const latest = await changeRequestService.getChangeRequestDetail(
        detail.requestId
      );
      return latest.status === "CANCELED"
        ? "취소된 요청입니다."
        : "이미 처리된 요청입니다.";
    },
    staleMessage: "이미 처리된 요청입니다.",
    onSettled: () => setDialog(null),
  });

  const { status } = detail;
  const isPending = status === "PENDING";
  const requester = resolveRequester(detail);
  const isCreator = requester.type === "CREATOR";
  const typeLabel = getTypeLabel(detail.type);
  const businessNumber = getBusinessNumber(detail);
  const kept = getKeptValues(detail);
  const processor = detail.history.find(
    (item) => item.event === status
  )?.actorLabel;

  return (
    <>
      <ReviewHead
        name={requester.name}
        chip={
          isPending ? undefined : (
            <ReviewStatusChip
              tone={status === "APPROVED" ? "approved" : "closed"}
            >
              {STATUS_LABELS[status]}
            </ReviewStatusChip>
          )
        }
        meta={
          <>
            {[
              typeLabel,
              detail.requestCode,
              `${formatDateTimeShort(detail.requestedAt)} 요청`,
              !isPending &&
                `${formatDateTimeShort(detail.processedAt)} ${STATUS_LABELS[status]}`,
              !isPending && status !== "CANCELED" && processor,
            ]
              .filter(Boolean)
              .join(" · ")}
            {isPending && deadline && (
              <>
                {" · "}
                <DeadlineText deadline={deadline} />
              </>
            )}
            {requester.id !== null && (
              <>
                {" · "}
                <Link
                  to={`${CHANGE_REQUESTER_DETAIL_PATHS[requester.type]}/${requester.id}`}
                  className={REVIEW_LINK}
                >
                  {CHANGE_REQUESTER_LABELS[requester.type]} 상세
                  <ArrowUpRight className="ml-0.5 inline size-3" aria-hidden />
                </Link>
              </>
            )}
          </>
        }
        actions={
          isPending && (
            <>
              <button
                type="button"
                className={REVIEW_BTN_DANGER}
                onClick={() => setDialog("reject")}
              >
                반려
              </button>
              <button
                type="button"
                className={REVIEW_BTN_PRIMARY}
                onClick={() => setDialog("approve")}
              >
                승인
              </button>
            </>
          )
        }
      />

      {isPending && (
        <dl className="grid shrink-0 grid-cols-[92px_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-sz-n-200 bg-sz-n-50 px-6 py-2.5 text-[13px] leading-5 break-keep text-sz-n-700">
          <dt className="font-semibold text-sz-n-900">승인하면</dt>
          <dd>{getApprovalEffect(detail)}</dd>
          {others.length > 0 && (
            <>
              <dt className="font-semibold text-sz-n-900">다른 대기 요청</dt>
              <dd>
                {others.map((other) => (
                  <span key={other.requestId} className="mr-3">
                    {getTypeLabel(other.type, other.typeLabel)} 1건 ·{" "}
                    <button
                      type="button"
                      className={REVIEW_LINK}
                      onClick={() =>
                        navigation.go(other.requestId, { status: "PENDING" })
                      }
                    >
                      열기
                    </button>
                  </span>
                ))}
              </dd>
            </>
          )}
        </dl>
      )}

      {/* 칸이 좁으면 서류 아래로 값이 내려가고 함께 스크롤된다 */}
      <div className="min-h-0 flex-1 overflow-y-auto @[620px]:grid @[620px]:grid-cols-[minmax(0,1fr)_300px] @[620px]:grid-rows-[minmax(0,1fr)] @[620px]:overflow-hidden @[760px]:grid-cols-[minmax(0,1fr)_352px]">
        <div className="flex h-[440px] min-h-0 min-w-0 flex-col @[620px]:h-auto">
          <EvidenceViewer detail={detail} isPaused={dialog !== null} />
        </div>
        <div className="border-t border-sz-n-200 px-5 pt-3.5 pb-5 break-keep @[620px]:overflow-y-auto @[620px]:border-t-0 @[620px]:border-l">
          {status === "REJECTED" && detail.rejectReason && (
            <Section>
              <ReviewReason
                label={`반려 사유 · ${isCreator ? "인플루언서" : "브랜드"}에 그대로 전달`}
                reason={detail.rejectReason}
              >
                {detail.rejectReasonDetail}
              </ReviewReason>
            </Section>
          )}

          <Section title={VALUE_TITLES[status]}>
            {getChangedValues(detail).map((value) => (
              <div key={value.key} className="py-[7px]">
                <p className="text-[12px] leading-[18px] text-sz-n-600">
                  {value.label}
                </p>
                {value.before !== undefined && (
                  <p className="text-[13px] leading-5 text-sz-n-600">
                    {status === "APPROVED" ? "이전" : "지금"} ·{" "}
                    {value.before || "없음"}
                  </p>
                )}
                <b className="block text-[16px] leading-6 font-semibold [overflow-wrap:anywhere] text-sz-n-900 tabular-nums">
                  {value.after}
                </b>
                {value.warning && (
                  <p className="text-[12px] leading-[18px] font-semibold text-sz-warning-text">
                    {value.warning}
                  </p>
                )}
              </div>
            ))}
          </Section>

          {isPending && (
            <Section title="확인할 것">
              <ol className="text-[13px] leading-5 text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
                {getChecks(detail).map((check, index) => (
                  <li key={index} className="flex gap-2 py-[3px]">
                    <span className="w-3 shrink-0 text-sz-n-600">
                      {index + 1}
                    </span>
                    <span className="min-w-0">{check}</span>
                  </li>
                ))}
              </ol>
              {/* 서류가 없는 요청은 서류 자리에 같은 버튼이 있다 */}
              {needsHometax(detail) && detail.evidence?.fileUrl && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {businessNumber && (
                    <ReviewCopyButton value={businessNumber}>
                      사업자등록번호 복사
                    </ReviewCopyButton>
                  )}
                  <HometaxLink className={REVIEW_BTN_SM} />
                </div>
              )}
            </Section>
          )}

          {detail.reason && (
            <Section
              title={`${isCreator ? "인플루언서가" : "브랜드가"} 적은 사유`}
            >
              <p className="text-[13px] leading-5 break-words whitespace-pre-wrap text-sz-n-700">
                {detail.reason}
              </p>
            </Section>
          )}

          {kept.length > 0 && (
            <Section>
              <details className="group">
                <summary className="flex cursor-pointer list-none justify-between rounded-[3px] text-[13px] leading-6 font-semibold text-sz-n-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500 [&::-webkit-details-marker]:hidden">
                  안 바뀌는 정보 {kept.length}개
                  <span className="text-[12px] font-normal text-sz-accent-600">
                    <span className="group-open:hidden">펼치기</span>
                    <span className="hidden group-open:inline">접기</span>
                  </span>
                </summary>
                <div className="mt-1">
                  <ReviewFields fields={kept} labelWidth={104} />
                </div>
              </details>
            </Section>
          )}

          <Section>
            <ReviewHistory items={toHistory(detail)} />
          </Section>
        </div>
      </div>

      {dialog === "approve" && (
        <ChangeRequestApprovalModal
          detail={detail}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onApprove={() =>
            void process(
              () => changeRequestService.approveChangeRequest(detail.requestId),
              `${requester.name} ${typeLabel} 요청을 승인했습니다.`
            )
          }
        />
      )}
      {dialog === "reject" && (
        <ChangeRequestRejectionModal
          detail={detail}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onReject={(reasonType, reasonDetail) =>
            void process(
              () =>
                changeRequestService.rejectChangeRequest(detail.requestId, {
                  reasonType,
                  reasonDetail: reasonDetail || undefined,
                }),
              `${requester.name} ${typeLabel} 요청을 반려했습니다.`
            )
          }
        />
      )}
    </>
  );
}
