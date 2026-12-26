import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { formatEventTime } from "@/common/utils/dueText";
import type { BrandModalKind } from "@/features/brandMember/components/BrandActionModals";
import type { AdminBrandDetail } from "@/features/brandMember/types";
import { brandConditions } from "@/features/brandMember/utils/view";
import {
  SideNote,
  Sub,
  SuspensionSection,
  WithdrawalSection,
} from "@/features/memberShared/components/panel/MemberSections";
import { threadPath } from "@/features/memberShared/constants/params";
import {
  eventDate,
  eventDateTime,
  wallMonthDay,
} from "@/features/memberShared/utils/format";

/** 오른쪽 칸 맨 위 — 탈퇴 신청 · 이용 정지 · 탈퇴한 브랜드. 활성이면 아무것도 없다 */
export function BrandHandling(props: {
  detail: AdminBrandDetail;
  /** 상세 화면 — 이의 신청 · 지급 · 처리한 사람까지 */
  isFull?: boolean;
  onOpen: (kind: BrandModalKind) => void;
}) {
  const { detail, isFull = false, onOpen } = props;
  const { currentStatus, withdrawalReview: review } = detail.rail;
  const { sanction, withdrawal, actions } = currentStatus;
  const connected = detail.operations.connectedCreatorCount;

  if (detail.memberStatus === "WITHDRAWN") {
    const approvedAt = isFull
      ? eventDateTime(withdrawal?.approvedAt)
      : eventDate(withdrawal?.approvedAt);
    const reason = withdrawal?.message ?? withdrawal?.reasonLabel;
    return (
      <PanelSection title="탈퇴한 브랜드">
        <KvList>
          <KvRow label="탈퇴일">
            {approvedAt}
            {withdrawal?.approvedByName &&
              ` · ${withdrawal.approvedByName} 승인`}
          </KvRow>
          {isFull && <KvRow label="사유">{reason || "적지 않음"}</KvRow>}
          <KvRow label="담당자 정보">탈퇴할 때 파기</KvRow>
          <KvRow label="거래 기록">5년 동안 따로 보관</KvRow>
        </KvList>
        <SideNote>다시 입점하려면 새로 신청해야 합니다.</SideNote>
      </PanelSection>
    );
  }

  return (
    <>
      {review && (
        <WithdrawalSection
          requestedAt={review.requestedAt}
          dueAt={review.dueAt}
          reason={review.message ?? review.reasonLabel}
          conditions={brandConditions(review)}
          note={
            !isFull && connected > 0
              ? `승인하면 연결된 인플루언서 ${connected}명과의 연결도 끝납니다.`
              : undefined
          }
          isLocked={!actions.canReviewWithdrawal}
          onApprove={() => onOpen("approve")}
          onReject={() => onOpen("reject")}
        />
      )}
      {sanction && (
        <SuspensionSection
          reasonLabel={sanction.reasonLabel}
          reasonDetail={sanction.reasonDetail}
          suspendedAt={sanction.suspendedAt}
          term={sanction.term}
          link={
            sanction.threadId === null
              ? undefined
              : { label: "운영팀 채널", to: threadPath(sanction.threadId) }
          }
          onRelease={actions.canRelease ? () => onOpen("release") : undefined}
        >
          {isFull && (
            <>
              {sanction.term?.appealDeadlineAt && (
                <KvRow label="이의 신청">
                  {wallMonthDay(sanction.term.appealDeadlineAt)}까지
                </KvRow>
              )}
              <KvRow label="브랜드 몫 지급">
                {sanction.payoutHeld ? (
                  <>
                    멈춤<Sub>풀린 다음 영업일에 지급</Sub>
                  </>
                ) : (
                  "그대로 지급"
                )}
              </KvRow>
              <KvRow label="처리">
                {[
                  formatEventTime(sanction.suspendedAt),
                  sanction.suspendedByName,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </KvRow>
            </>
          )}
        </SuspensionSection>
      )}
    </>
  );
}
