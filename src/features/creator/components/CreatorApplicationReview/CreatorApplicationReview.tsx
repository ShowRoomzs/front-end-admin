import { formatEventTime, type DueInfo } from "@/common/utils/dueText";
import { formatDateOnly } from "@/common/utils/formatDate";
import ApplicationApprovalModal from "@/features/creator/components/ApplicationApprovalModal/ApplicationApprovalModal";
import ApplicationRejectionModal from "@/features/creator/components/ApplicationRejectionModal/ApplicationRejectionModal";
import {
  CREATOR_REJECTION_REASON_LABELS,
  SNS_TYPE_LABELS,
} from "@/features/creator/constants/params";
import {
  CREATOR_APPLICATION_DETAIL_QUERY_KEY,
  CREATOR_APPLICATION_LIST_QUERY_KEY,
} from "@/features/creator/constants/queryKey";
import { useGetApplicationCreatorId } from "@/features/creator/hooks/useGetApplicationCreatorId";
import {
  creatorService,
  type CreatorApplicationDetailInfo,
} from "@/features/creator/services/creatorService";
import { markDummy } from "@/features/creator/utils/dummyField";
import { getInvitedBrandName } from "@/features/creator/utils/invitation";
import { canReapplyNow } from "@/features/creator/utils/reapply";
import { DueLabel } from "@/common/components/Panel/DueText";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import {
  PanelSection,
  PanelSide,
  PanelSideBody,
} from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  PreviousRejectionSection,
  ReviewActions,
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

/** 이미 처리된 신청 — 백엔드 CreatorApplicationService.approve · reject */
const STALE_CODES = ["INVALID_APPLICATION_STATUS"];

const join = (...values: Array<string | null | undefined>) =>
  values.filter(Boolean).join(" · ");

function toHistory(
  detail: CreatorApplicationDetailInfo
): Array<ReviewHistoryItem> {
  const items = (detail.processingHistory ?? []).map(
    (item): ReviewHistoryItem => {
      const at = item.processedAt;
      if (item.type === "APPLICATION_REJECTED") {
        return {
          at,
          text: join("반려", item.processorEmail),
          note:
            detail.noticeSent === false ? (
              <span className="font-semibold text-sz-warning-text">
                통지 메일 실패
              </span>
            ) : (
              detail.noticeSent && "사유를 이메일로 안내"
            ),
        };
      }
      return {
        at,
        text:
          item.type === "APPLICATION_APPROVED"
            ? join("승인", item.processorEmail)
            : "신청 접수",
      };
    }
  );
  if (detail.personalDataPurgedAt) {
    items.push({
      at: detail.personalDataPurgedAt,
      text: "신청 정보 파기 · 자동",
    });
  }
  // 서버는 접수 → 처리 순으로 준다. 화면은 최신순
  return items.reverse();
}

function ChannelLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
      {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗
    </a>
  );
}

const formatFollowers = (count: number | null) =>
  count === null ? "—" : `${count.toLocaleString()}명`;

/** 반려 사유와 내부 기록, 신청 정보를 언제 지우는지(지웠는지) */
function RejectionSection({
  detail,
}: {
  detail: CreatorApplicationDetailInfo;
}) {
  const getPurgeNote = () => {
    if (detail.personalDataPurgedAt) {
      return (
        <>
          {/* 파기 예정일이 없는 옛 반려는 반려와 함께 파기했다 */}
          {detail.personalDataPurgeDueAt && "반려일부터 14일이 지나 "}신청
          정보를 파기했습니다. 휴대폰 번호는 되돌릴 수 없는 값으로만 1년
          보관하고, 같은 번호로 다시 신청하면 「이전 반려」로 표시합니다.
        </>
      );
    }
    return (
      detail.personalDataPurgeDueAt && (
        <>
          <b>
            {formatDateOnly(detail.personalDataPurgeDueAt)}에 신청 정보를
            파기합니다.
          </b>{" "}
          실명 · 생년월일 · 연락처 · 팔로워 수 · 업무 이메일 · 동의 내역을
          지우고 계정 아이디와 채널 주소만 남깁니다.
          {canReapplyNow(detail.reapplyAvailableOn) &&
            " 신청자는 그 전에도 새 신청서로 다시 신청할 수 있습니다."}
        </>
      )
    );
  };

  return (
    <ReviewReason
      reason={
        (detail.rejectReasonType &&
          CREATOR_REJECTION_REASON_LABELS[detail.rejectReasonType]) ??
        detail.rejectReasonType ??
        "사유 없음"
      }
      note={getPurgeNote()}
    >
      {(detail.applicantNotice || detail.rejectReasonDetail) && (
        <ReviewFields
          fields={[
            ...(detail.applicantNotice
              ? [
                  {
                    label: "신청자에게 보낸 사유",
                    value: detail.applicantNotice,
                  },
                ]
              : []),
            ...(detail.rejectReasonDetail
              ? [{ label: "내부 기록", value: detail.rejectReasonDetail }]
              : []),
          ]}
        />
      )}
    </ReviewReason>
  );
}

/** 가운데 신청 내용과 오른쪽 확인할 것 — 신청 하나 */
export default function CreatorApplicationReview(props: {
  detail: CreatorApplicationDetailInfo;
  deadline: DueInfo | null;
  tab: ReviewTab;
  pendingIds: Array<number>;
  removePending: (id: number) => Promise<void>;
  navigation: ReturnType<typeof useReviewNavigation>;
}) {
  const { detail, deadline, tab, pendingIds, removePending, navigation } =
    props;
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const creatorId = useGetApplicationCreatorId(detail);

  const { isSubmitting, process } = useReviewProcess({
    id: detail.applicationId,
    tab,
    pendingIds,
    removePending,
    navigation,
    queryKeys: [
      CREATOR_APPLICATION_LIST_QUERY_KEY,
      CREATOR_APPLICATION_DETAIL_QUERY_KEY,
    ],
    staleCodes: STALE_CODES,
    staleMessage: "이미 처리된 신청입니다.",
    onSettled: () => setDialog(null),
  });

  const isPending = detail.status === "PENDING";
  const isRejected = detail.status === "REJECTED";
  const isPurged = !!detail.personalDataPurgedAt;
  const name = `@${detail.accountId}`;
  const code = `INF-${detail.applicationId}`;
  const submitted = `${formatEventTime(detail.appliedAt)} 신청`;

  const channelField: ReviewField = {
    label: "채널 주소",
    value: detail.channelUrl && <ChannelLink url={detail.channelUrl} />,
  };

  const invitedBrand = getInvitedBrandName(detail.applicationId);
  const channelFields: Array<ReviewField> = [
    {
      label: "플랫폼",
      value: SNS_TYPE_LABELS[detail.snsType] ?? detail.snsType,
    },
    { label: "팔로워 수", value: formatFollowers(detail.followerCount) },
    channelField,
    ...(invitedBrand === undefined
      ? []
      : [
          {
            label: "가입 경로",
            value: invitedBrand ? `브랜드 초대 · ${invitedBrand}` : "직접 신청",
          },
        ]),
  ];

  return (
    <>
      <PanelMain hasLeftLine>
        <ReviewHead
          name={name}
          status={detail.status}
          meta={[
            code,
            submitted,
            isPending && deadline && <DueLabel due={deadline} />,
            isPending &&
              !!detail.previousRejections?.length &&
              `이전 반려 ${detail.previousRejections.length}건`,
            creatorId !== undefined && (
              <PanelLink to={`/showroom/list/${creatorId}`}>
                인플루언서 상세
              </PanelLink>
            ),
          ]}
        />
        <PanelSideBody>
          {isRejected && <RejectionSection detail={detail} />}
          {isPurged ? (
            <PanelSection title="남은 정보">
              <ReviewFields
                fields={[
                  channelField,
                  {
                    label: "다시 신청",
                    value:
                      canReapplyNow(detail.reapplyAvailableOn) &&
                      "바로 가능 · 새 신청으로 접수",
                  },
                ]}
              />
            </PanelSection>
          ) : (
            <>
              <PanelSection title="활동 채널">
                <ReviewFields fields={channelFields} />
              </PanelSection>
              <PanelSection title="본인 정보">
                <ReviewFields
                  fields={[
                    { label: "실명", value: markDummy(detail.name) },
                    {
                      label: "생년월일",
                      value: markDummy(detail.birthday)?.replace(
                        /^(\d{4})-(\d{2})-(\d{2})$/,
                        "$1.$2.$3"
                      ),
                    },
                    { label: "휴대폰", value: markDummy(detail.phoneNumber) },
                    { label: "업무 이메일", value: detail.businessEmail },
                  ]}
                />
              </PanelSection>
              {isPending && invitedBrand && (
                <PanelSection title="승인하면">
                  <p className="break-keep text-[13px] leading-5 text-sz-n-900">
                    {invitedBrand}의 연결 요청이 바로 전달됩니다. 반려하면 그
                    제안은 닫힙니다.
                  </p>
                </PanelSection>
              )}
              <PreviousRejectionSection
                rejections={detail.previousRejections}
              />
            </>
          )}
        </PanelSideBody>
      </PanelMain>

      <PanelSide>
        <PanelSideBody>
          {!isPurged && detail.marketingAgree !== null && (
            <PanelSection title="약관 동의">
              <ReviewFields
                fields={[
                  // 이용약관에 동의하지 않으면 신청할 수 없다
                  { label: "이용약관", value: "동의" },
                  {
                    label: "마케팅 수신",
                    value: detail.marketingAgree ? "동의" : "동의하지 않음",
                  },
                ]}
              />
            </PanelSection>
          )}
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
        <ApplicationApprovalModal
          accountId={detail.accountId}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onApprove={() =>
            void process(
              () =>
                creatorService.approveCreatorApplication(detail.applicationId),
              `${name} 입점 신청을 승인했습니다.`
            )
          }
        />
      )}
      {dialog === "reject" && (
        <ApplicationRejectionModal
          applicationId={detail.applicationId}
          accountId={detail.accountId}
          hasApplicantReason={detail.applicantNotice !== undefined}
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onReject={(reasonType, reasonDetail, applicantNotice) =>
            void process(
              () =>
                creatorService.rejectCreatorApplication(detail.applicationId, {
                  rejectReasonType: reasonType,
                  applicantNotice,
                  rejectReasonDetail: reasonDetail || undefined,
                }),
              `${name} 입점 신청을 반려했습니다.`
            )
          }
        />
      )}
    </>
  );
}
