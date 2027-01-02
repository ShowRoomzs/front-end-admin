import { formatEventTime, type DueInfo } from "@/common/utils/dueText";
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
import { useRequesterFields } from "@/features/changeRequest/hooks/useRequesterFields";
import { getTypeLabel } from "@/features/changeRequest/utils/requester";
import {
  getBusinessNumber,
  getChangedValues,
  getKeptValues,
} from "@/features/changeRequest/utils/values";
import { DueLabel } from "@/common/components/Panel/DueText";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import {
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { LINK_CLASS, PANEL_BTN_SM } from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  ReviewActions,
  ReviewCopyButton,
  ReviewFields,
  ReviewHead,
  ReviewHistory,
  ReviewReason,
  type ReviewField,
  type ReviewHistoryItem,
} from "@/features/review/components/ReviewParts";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import { useReviewProcess } from "@/features/review/hooks/useReviewProcess";
import type { ReviewTab } from "@/features/review/types";
import { useState } from "react";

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

/** 가운데 서류와 오른쪽 바뀌는 값 — 요청 하나 */
export default function ChangeRequestReview(props: {
  detail: ChangeRequestDetailInfo;
  deadline: DueInfo | null;
  tab: ReviewTab;
  pendingIds: Array<number>;
  removePending: (id: number) => Promise<void>;
  navigation: ReturnType<typeof useReviewNavigation>;
}) {
  const { detail, deadline, tab, pendingIds, removePending, navigation } =
    props;
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const others = detail.otherPendingRequests;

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
  const requester = detail.requester;
  const isCreator = requester.type === "CREATOR";
  const typeLabel = getTypeLabel(detail.type);
  const businessNumber = getBusinessNumber(detail);
  const memberFields = useRequesterFields(detail);
  const kept = getKeptValues(detail, memberFields);
  const businessType = memberFields.find(
    (field) => field.label === "사업자 구분"
  )?.value;

  return (
    <>
      <PanelMain hasLeftLine>
        <ReviewHead
          name={requester.name}
          status={status}
          meta={[
            typeLabel,
            detail.requestCode,
            `${formatEventTime(detail.requestedAt)} 요청`,
            isPending && deadline && <DueLabel due={deadline} />,
            requester.id !== null && (
              <PanelLink
                to={`${CHANGE_REQUESTER_DETAIL_PATHS[requester.type]}/${requester.id}`}
              >
                {CHANGE_REQUESTER_LABELS[requester.type]} 상세
              </PanelLink>
            ),
          ]}
        />
        <EvidenceViewer detail={detail} isPaused={dialog !== null} />
      </PanelMain>

      <PanelSide>
        <PanelSideBody>
          {status === "REJECTED" && detail.rejectReason && (
            <ReviewReason reason={detail.rejectReason}>
              {detail.rejectReasonDetail}
            </ReviewReason>
          )}

          <PanelSection title={VALUE_TITLES[status]}>
            {/* 시안 `.cv` — 이름 | 새 값(14px/600), 그 아래 지금 값 */}
            <dl className="text-[13px] leading-5">
              {getChangedValues(detail).map((value) => (
                <div
                  key={value.key}
                  className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-3 py-[5px]"
                >
                  <dt className="break-keep text-sz-n-600">{value.label}</dt>
                  <dd className="min-w-0 break-keep [overflow-wrap:anywhere]">
                    <b className="block text-[14px] font-semibold tabular-nums text-sz-n-900">
                      {value.after}
                    </b>
                    {value.before !== undefined && (
                      <span className="block text-sz-n-600">
                        {status === "APPROVED" ? "이전" : "지금"}{" "}
                        {value.before || "없음"}
                      </span>
                    )}
                    {value.warning && (
                      <span className="block text-[12px] font-semibold leading-[18px] text-sz-warning-text">
                        {value.warning}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </PanelSection>

          {isPending && (
            <PanelSection title="확인할 것">
              <ol className="break-keep text-[13px] leading-5 text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
                {getChecks(detail, businessType).map((check, index) => (
                  <li key={index} className="flex gap-2 py-[3px]">
                    <span className="w-3 shrink-0 text-sz-n-600">
                      {index + 1}
                    </span>
                    <span className="min-w-0">{check}</span>
                  </li>
                ))}
              </ol>
              {/* 서류가 없는 요청은 서류 자리에 같은 버튼이 있다 */}
              {needsHometax(detail) &&
                detail.evidences.some((file) => file.fileUrl) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {businessNumber && (
                      <ReviewCopyButton value={businessNumber}>
                        사업자등록번호 복사
                      </ReviewCopyButton>
                    )}
                    <HometaxLink className={PANEL_BTN_SM} />
                  </div>
                )}
            </PanelSection>
          )}

          {detail.reason && (
            <PanelSection
              title={`${isCreator ? "인플루언서가" : "브랜드가"} 적은 사유`}
            >
              <p className="whitespace-pre-wrap break-keep text-[13px] leading-5 text-sz-n-900 [overflow-wrap:anywhere]">
                {detail.reason}
              </p>
            </PanelSection>
          )}

          {isPending && (
            <PanelSection title="승인하면">
              <p className="break-keep text-[13px] leading-5 text-sz-n-900">
                {getApprovalEffect(detail)}
              </p>
            </PanelSection>
          )}

          {isPending && others.length > 0 && (
            <PanelSection title="다른 대기 요청">
              {others.map((other) => (
                <p
                  key={other.requestId}
                  className="text-[13px] leading-5 text-sz-n-900"
                >
                  {getTypeLabel(other.type, other.typeLabel)} 1건 ·{" "}
                  <button
                    type="button"
                    className={LINK_CLASS}
                    onClick={() =>
                      navigation.go(other.requestId, { status: "PENDING" })
                    }
                  >
                    열기
                  </button>
                </p>
              ))}
            </PanelSection>
          )}

          {kept.length > 0 && <KeptValuesSection fields={kept} />}

          <ReviewHistory items={toHistory(detail)} />
        </PanelSideBody>
        {isPending && (
          <ReviewActions
            onReject={() => setDialog("reject")}
            onApprove={() => setDialog("approve")}
          />
        )}
      </PanelSide>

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

/** 안 바뀌는 정보는 접어 둔다 */
function KeptValuesSection({ fields }: { fields: Array<ReviewField> }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <PanelSection
      title={`안 바뀌는 정보 ${fields.length}개`}
      action={
        <button
          type="button"
          aria-expanded={isOpen}
          className={`${LINK_CLASS} text-[12px]`}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? "접기" : "펼치기"}
        </button>
      }
    >
      {isOpen && <ReviewFields fields={fields} />}
    </PanelSection>
  );
}
