import { WITHDRAWN_RECORDS_TEXT } from "@/features/memberShared/constants/withdrawalCopy";
import { CashReceiptRow } from "@/features/influencerMember/components/CashReceipt";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { formatEventTime } from "@/common/utils/dueText";
import type { AdminCreatorDetail } from "@/features/influencerMember/types";
import { creatorConditions } from "@/features/influencerMember/utils/view";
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

/** 오른쪽 칸 맨 위 — 탈퇴 신청 · 이용 정지 · 탈퇴한 인플루언서. 활성이면 아무것도 없다 */
export function InfluencerHandling(props: {
  detail: AdminCreatorDetail;
  /** 상세 화면 — 이의 신청 · 처리한 사람까지 */
  isFull?: boolean;
  /** 요약에서만 — 승인하면 끝나는 연결 수 */
  connectedCount?: number;
}) {
  const { detail, isFull = false, connectedCount = 0 } = props;
  const {
    currentStatus,
    withdrawalReview: review,
    operatorChannelThreadId: threadId,
  } = detail.rail;
  const { suspension, withdrawal } = currentStatus;

  if (detail.status === "WITHDRAWN") {
    const withdrawnAt = isFull
      ? eventDateTime(withdrawal?.withdrawnAt)
      : eventDate(withdrawal?.withdrawnAt);
    return (
      <PanelSection title="탈퇴한 인플루언서">
        <KvList labelWidth={isFull ? 116 : 92}>
          <KvRow label="탈퇴일">
            {withdrawnAt}
            {withdrawal?.operatorName && ` · ${withdrawal.operatorName} 승인`}
          </KvRow>
          <KvRow label="개인정보">탈퇴할 때 파기</KvRow>
          <KvRow label="거래 기록">{WITHDRAWN_RECORDS_TEXT}</KvRow>
          <KvRow label="쇼룸">비공개</KvRow>
        </KvList>
        <SideNote>
          다시 활동하려면 새로 신청해야 합니다.
          {isFull && " 소비자 계정은 그대로 남아 있습니다."}
        </SideNote>
      </PanelSection>
    );
  }

  return (
    <>
      {review && (
        <WithdrawalSection
          requestedAt={review.requestedAt}
          dueAt={review.dueDate}
          reason={review.reasonText}
          conditions={creatorConditions(review)}
          note={
            connectedCount > 0
              ? `승인하면 연결된 브랜드 ${connectedCount}곳과의 연결도 종료됩니다.`
              : undefined
          }
          isFull={isFull}
        >
          {review.pendingCashReceipt && (
            <CashReceiptRow receipt={review.pendingCashReceipt} />
          )}
        </WithdrawalSection>
      )}
      {suspension && (
        <SuspensionSection
          reasonLabel={suspension.reasonLabel}
          reasonDetail={suspension.reasonDetail}
          suspendedAt={suspension.suspendedAt}
          term={suspension.term}
          link={
            threadId === null
              ? undefined
              : { label: "운영팀 채널", to: threadPath(threadId) }
          }
          isFull={isFull}
        >
          {isFull && suspension.term?.appealDeadlineAt && (
            <KvRow label="이의 신청">
              {wallMonthDay(suspension.term.appealDeadlineAt)}까지
            </KvRow>
          )}
          <KvRow label="리워드">
            {suspension.payoutHeld ? (
              <>
                멈춤<Sub>풀린 다음 영업일에 지급</Sub>
              </>
            ) : (
              <>
                계속 지급
                {isFull && <Sub>정산 정보와 관계없는 사유</Sub>}
              </>
            )}
          </KvRow>
          {isFull && (
            <KvRow label="처리">
              {[
                formatEventTime(suspension.suspendedAt),
                suspension.operatorName,
              ]
                .filter(Boolean)
                .join(" · ")}
            </KvRow>
          )}
        </SuspensionSection>
      )}
    </>
  );
}
