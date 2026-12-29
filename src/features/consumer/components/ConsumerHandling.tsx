import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { formatEventTime, toKstDate, todayInKst } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type { ConsumerDetail } from "@/features/consumer/types/consumerDetail";
import { inquiryPath, latestAppeal } from "@/features/consumer/utils/view";
import {
  SideNote,
  Sub,
  SuspensionSection,
} from "@/features/memberShared/components/panel/MemberSections";
import {
  eventDate,
  eventDateTime,
  eventMonthDay,
  retentionText,
  wallMonthDay,
} from "@/features/memberShared/utils/format";

/** 이의 신청 — 검토하고 알려야 하는 날은 서버가 아직 내리지 않는다(AF-48) */
function AppealText({ detail }: { detail: ConsumerDetail }) {
  const appeal = latestAppeal(detail);
  if (appeal) {
    return (
      <>
        {eventMonthDay(appeal.createdAt)} 접수
        {appeal.answered ? " · 답변완료" : <Sub>검토 기한 준비 중</Sub>}
      </>
    );
  }
  const deadline = detail.statusCard.sanction?.term?.appealDeadlineAt;
  return (
    <>
      없음
      {deadline && (
        <Sub>
          {wallMonthDay(deadline)}
          {toKstDate(parseServerDateTime(deadline)).isBefore(todayInKst())
            ? "에 기한이 끝남"
            : "까지 할 수 있음"}
        </Sub>
      )}
    </>
  );
}

/** 오른쪽 칸 맨 위 — 이용 정지 · 탈퇴한 소비자. 활성이면 아무것도 없다 */
export function ConsumerHandling(props: {
  detail: ConsumerDetail;
  /** 상세 화면 — 이의 신청이 없어도 적고, 처리한 사람까지 */
  isFull?: boolean;
  onRelease: () => void;
}) {
  const { detail, isFull = false, onRelease } = props;
  const { sanction, withdrawal, actions } = detail.statusCard;

  if (detail.status === "WITHDRAWN") {
    const withdrawnAt = withdrawal?.withdrawnAt;
    return (
      <PanelSection title="탈퇴한 소비자">
        <KvList>
          {isFull ? (
            <>
              <KvRow label="탈퇴일">{eventDateTime(withdrawnAt)}</KvRow>
              <KvRow label="방법">본인이 앱에서 탈퇴</KvRow>
              <KvRow label="개인정보">탈퇴할 때 파기</KvRow>
            </>
          ) : (
            <>
              <KvRow label="탈퇴일">
                {eventDate(withdrawnAt)} · 본인이 앱에서 탈퇴
              </KvRow>
              <KvRow label="개인정보">탈퇴할 때 파기</KvRow>
              <KvRow label="주문 · 결제 기록">
                {retentionText(withdrawnAt, 5)} 따로 보관
              </KvRow>
            </>
          )}
        </KvList>
        {isFull && (
          <SideNote>
            탈퇴한 계정은 되살릴 수 없습니다. 다시 이용하려면 새로 가입해야
            합니다.
          </SideNote>
        )}
      </PanelSection>
    );
  }

  if (!sanction) return null;
  const appeal = latestAppeal(detail);

  return (
    <SuspensionSection
      reasonLabel={sanction.reasonLabel}
      reasonDetail={sanction.reasonDetail}
      suspendedAt={sanction.suspendedAt}
      term={sanction.term}
      link={
        appeal
          ? { label: "이의 신청 보기", to: inquiryPath(appeal.inquiryId) }
          : undefined
      }
      onRelease={actions.canRelease ? onRelease : undefined}
    >
      {(isFull || appeal) && (
        <KvRow label="이의 신청">
          <AppealText detail={detail} />
        </KvRow>
      )}
      {isFull && (
        <KvRow label="처리">
          {[formatEventTime(sanction.suspendedAt), sanction.suspendedByName]
            .filter(Boolean)
            .join(" · ")}
        </KvRow>
      )}
    </SuspensionSection>
  );
}
