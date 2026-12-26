import {
  formatDateOnly,
  formatDateTimeShort,
} from "@/common/utils/formatDate";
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
import { DeadlineText } from "@/features/review/components/ReviewList";
import {
  PreviousRejectionNote,
  ReviewBody,
  ReviewColumns,
  ReviewFields,
  ReviewHead,
  ReviewHistory,
  ReviewNote,
  ReviewReason,
  ReviewSection,
  ReviewStatusChip,
  type ReviewField,
  type ReviewHistoryItem,
} from "@/features/review/components/ReviewParts";
import {
  REVIEW_BTN,
  REVIEW_BTN_DANGER,
  REVIEW_BTN_PRIMARY,
  REVIEW_LINK,
} from "@/features/review/constants/style";
import type { useReviewNavigation } from "@/features/review/hooks/useReviewNavigation";
import { useReviewProcess } from "@/features/review/hooks/useReviewProcess";
import type { ReviewTab } from "@/features/review/types";
import type { ReviewDeadline } from "@/features/review/utils/deadline";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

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
          note: detail.noticeSent ? "사유를 이메일로 통지" : undefined,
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
    <a href={url} target="_blank" rel="noreferrer" className={REVIEW_LINK}>
      {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
      <ArrowUpRight className="ml-0.5 inline size-3.5" aria-hidden />
    </a>
  );
}

/** 시안 03 `.big` — 서류가 없는 심사라 팔로워 수와 채널 확인을 맨 위에 크게 둔다 */
function ChannelSummary({ detail }: { detail: CreatorApplicationDetailInfo }) {
  const platform = SNS_TYPE_LABELS[detail.snsType] ?? detail.snsType;
  const items = [
    { label: "팔로워 수", value: formatFollowers(detail.followerCount) },
    { label: "플랫폼", value: platform },
  ];
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-8 gap-y-3 rounded-[8px] border border-sz-n-200 px-5 py-4">
      {items.map((item) => (
        <div key={item.label}>
          <p className="text-[12px] text-sz-n-600">{item.label}</p>
          <b className="text-[20px] font-semibold text-sz-n-900 tabular-nums">
            {item.value}
          </b>
        </div>
      ))}
      {detail.channelUrl && (
        <a
          href={detail.channelUrl}
          target="_blank"
          rel="noreferrer"
          className={`${REVIEW_BTN} ml-auto gap-1`}
        >
          {platform}에서 확인
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}

const formatFollowers = (count: number | null) =>
  count === null ? "—" : `${count.toLocaleString()}명`;

/** 반려한 신청의 맨 위 — 신청자에게 간 사유와 내부 기록, 파기 안내 */
function RejectionSummary({ detail }: { detail: CreatorApplicationDetailInfo }) {
  const isPurged = !!detail.personalDataPurgedAt;
  return (
    <>
      {detail.rejectReasonType && (
        <ReviewReason
          label={
            <>
              반려 사유
              {detail.noticeSent === true && " · 신청자에게 이메일로 통지함"}
              {detail.noticeSent === false && (
                <>
                  {" · "}
                  <span className="font-medium text-sz-warning-text">
                    통지 메일 실패
                  </span>
                </>
              )}
            </>
          }
          reason={
            CREATOR_REJECTION_REASON_LABELS[detail.rejectReasonType] ??
            detail.rejectReasonType
          }
        >
          {detail.rejectReasonDetail &&
            `내부 기록 · ${detail.rejectReasonDetail}`}
        </ReviewReason>
      )}
      {isPurged ? (
        <ReviewNote>
          {/* 파기 예정일이 없는 옛 반려는 반려와 함께 파기했다 */}
          {detail.personalDataPurgeDueAt && "반려일부터 14일이 지나 "}신청 정보를
          파기했습니다. 휴대폰 번호는 되돌릴 수 없는 값으로만 1년 보관하고, 같은
          번호로 다시 신청하면 「이전 반려」로 표시합니다.
        </ReviewNote>
      ) : (
        detail.personalDataPurgeDueAt && (
          <ReviewNote>
            <b>
              {formatDateOnly(detail.personalDataPurgeDueAt)}에 신청 정보를
              파기합니다.
            </b>{" "}
            실명 · 생년월일 · 연락처 · 팔로워 수 · 업무 이메일 · 동의 내역을
            지우고 계정 아이디와 채널 주소만 남깁니다.
            {canReapplyNow(detail.reapplyAvailableOn) &&
              " 신청자는 그 전에도 새 신청서로 다시 신청할 수 있습니다."}
          </ReviewNote>
        )
      )}
    </>
  );
}

/** 오른쪽 신청 내용 — 신청 하나 */
export default function CreatorApplicationReview(props: {
  detail: CreatorApplicationDetailInfo;
  deadline: ReviewDeadline | null;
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
  const submitted = `${formatDateTimeShort(detail.appliedAt)} 신청`;
  const processed = `${formatDateTimeShort(detail.processedAt)} ${isRejected ? "반려" : "승인"}`;

  const accountField: ReviewField = { label: "계정 아이디", value: name };
  const channelField: ReviewField = {
    label: "채널 주소",
    value: detail.channelUrl && <ChannelLink url={detail.channelUrl} />,
  };

  const invitedBrand = getInvitedBrandName(detail.applicationId);
  const channelFields: Array<ReviewField> = [
    accountField,
    channelField,
    {
      label: "팔로워 수",
      value: formatFollowers(detail.followerCount),
      note: detail.followerCount !== null && "신청자가 적은 값",
    },
    ...(invitedBrand === undefined
      ? []
      : [
          {
            label: "가입 경로",
            value: invitedBrand ? `브랜드 초대 · ${invitedBrand}` : "직접 신청",
          },
        ]),
    {
      label: "마케팅 수신",
      value:
        detail.marketingAgree === null
          ? null
          : detail.marketingAgree
            ? "동의"
            : "동의하지 않음",
    },
  ];

  return (
    <>
      <ReviewHead
        name={name}
        chip={
          isPending ? undefined : (
            <ReviewStatusChip tone={isRejected ? "closed" : "approved"}>
              {isRejected ? "반려" : "승인"}
            </ReviewStatusChip>
          )
        }
        meta={
          isPending ? (
            <>
              {join(code, submitted)}
              {deadline && (
                <>
                  {" · "}
                  <DeadlineText deadline={deadline} />
                </>
              )}
            </>
          ) : (
            join(code, submitted, processed, detail.processorEmail)
          )
        }
        actions={
          isPending ? (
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
          ) : (
            creatorId !== undefined && (
              <Link to={`/showroom/list/${creatorId}`} className={REVIEW_BTN}>
                인플루언서 상세 보기
              </Link>
            )
          )
        }
      />

      <ReviewBody>
        {isRejected && <RejectionSummary detail={detail} />}
        {isPurged ? (
          <ReviewSection title="남은 정보">
            <ReviewFields
              fields={[
                accountField,
                channelField,
                {
                  label: "다시 신청",
                  value:
                    canReapplyNow(detail.reapplyAvailableOn) &&
                    "바로 가능 · 새 신청으로 접수",
                },
              ]}
            />
          </ReviewSection>
        ) : (
          <>
            <ChannelSummary detail={detail} />
            <PreviousRejectionNote rejections={detail.previousRejections} />
            {isPending && invitedBrand && (
              <ReviewNote>
                <b>{invitedBrand}이 초대한 신청</b> · 승인하면 {invitedBrand}의
                연결 요청이 바로 전달되고, 반려하면 그 제안은 닫힙니다.
              </ReviewNote>
            )}
            <ReviewColumns>
              <ReviewSection title="본인 정보">
                <ReviewFields
                  fields={[
                    {
                      label: "실명",
                      value: markDummy(detail.name),
                      note: detail.identityVerifiedAt && "본인인증 완료",
                    },
                    {
                      label: "생년월일",
                      value: markDummy(detail.birthday)?.replace(
                        /^(\d{4})-(\d{2})-(\d{2})$/,
                        "$1.$2.$3"
                      ),
                    },
                    { label: "연락처", value: markDummy(detail.phoneNumber) },
                    { label: "업무 이메일", value: detail.businessEmail },
                  ]}
                />
              </ReviewSection>
              <ReviewSection title="활동 채널">
                <ReviewFields fields={channelFields} />
              </ReviewSection>
            </ReviewColumns>
          </>
        )}
        <ReviewHistory items={toHistory(detail)} />
      </ReviewBody>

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
          isSubmitting={isSubmitting}
          onClose={() => setDialog(null)}
          onReject={(reasonType, reasonDetail) =>
            void process(
              () =>
                creatorService.rejectCreatorApplication(detail.applicationId, {
                  rejectReasonType: reasonType,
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
