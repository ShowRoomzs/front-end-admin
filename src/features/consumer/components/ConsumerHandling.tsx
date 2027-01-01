import { DueText } from "@/common/components/Panel/DueText";
import {
  KvList,
  KvRow,
  PanelSection,
} from "@/common/components/Panel/PanelSide";
import { PANEL_BTN, TEXT_FAINT } from "@/common/components/Panel/panelStyle";
import { NowTitle } from "@/common/components/Panel/StatusBlocks";
import { formatEventTime, toKstDate, todayInKst } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import type { ConsumerDetail } from "@/features/consumer/types/consumerDetail";
import {
  appealDueAt,
  inquiryPath,
  latestAppeal,
} from "@/features/consumer/utils/view";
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
import { Link } from "react-router-dom";

/** 이의 신청 — 상세에서는 「지금」 칸에 적는다 */
function AppealText(props: { detail: ConsumerDetail; isFull: boolean }) {
  const { detail, isFull } = props;
  const appeal = latestAppeal(detail);
  const due = appealDueAt(detail);
  if (appeal) {
    return (
      <>
        {eventMonthDay(appeal.createdAt)} 접수
        {appeal.answered
          ? " · 답변 완료"
          : !isFull &&
            due && (
              <>
                {" · "}
                <DueText dueAt={due} /> 검토
              </>
            )}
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
            ? "에 기한 종료"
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
}) {
  const { detail, isFull = false } = props;
  const { sanction, withdrawal } = detail.statusCard;
  const labelWidth = isFull ? 116 : 92;

  if (detail.status === "WITHDRAWN") {
    const withdrawnAt = withdrawal?.withdrawnAt;
    return (
      <PanelSection title="탈퇴한 소비자">
        <KvList labelWidth={labelWidth}>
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
  const isReviewing = isFull && !!appeal && !appeal.answered;
  const suspension = (
    <SuspensionSection
      reasonLabel={sanction.reasonLabel}
      reasonDetail={sanction.reasonDetail}
      suspendedAt={sanction.suspendedAt}
      term={sanction.term}
      link={
        appeal && !isReviewing
          ? { label: "이의 신청 보기", to: inquiryPath(appeal.inquiryId) }
          : undefined
      }
      isFull={isFull}
    >
      {(isFull || appeal) && (
        <KvRow label="이의 신청">
          <AppealText detail={detail} isFull={isFull} />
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

  if (!isReviewing) return suspension;
  return (
    <>
      <PanelSection title="지금">
        <NowTitle>이의 신청 검토</NowTitle>
        <KvList labelWidth={116}>
          <KvRow label="검토 기한">
            <DueText dueAt={appealDueAt(detail)} isFull />
          </KvRow>
          <KvRow label="결과 안내">
            <span className={TEXT_FAINT}>준비 중</span>
          </KvRow>
        </KvList>
        <Link
          to={inquiryPath(appeal.inquiryId)}
          className={`${PANEL_BTN} mt-3`}
        >
          이의 신청 보기 ↗
        </Link>
      </PanelSection>
      {suspension}
    </>
  );
}
