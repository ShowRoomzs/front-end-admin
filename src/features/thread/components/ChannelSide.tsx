import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  SideBody,
  SideSection,
  SideTitle,
  SideWork,
} from "@/features/thread/components/SideBlocks";
import { threadSearchPath } from "@/features/thread/constants/params";
import { useChannelWorks } from "@/features/thread/hooks/useChannelExtras";
import type { ChannelInfo } from "@/features/thread/types";
import { formatKstMonthDay } from "@/features/thread/utils/format";
import { memberDetailPath } from "@/features/thread/utils/memberLink";

/** 오른쪽 칸 — 누구인지와 지금 진행 중인 일 */
export default function ChannelSide(props: { info: ChannelInfo }) {
  const { info } = props;
  const { profile, sanction } = info;
  const isBrand = info.tab === "BRAND";
  const isWithdrawn = info.memberStatus === "WITHDRAWN";

  return (
    <SideBody>
      <SideTitle to={memberDetailPath(info)}>{info.name}</SideTitle>
      <KvList>
        {profile?.managerName && (
          <KvRow label={isBrand ? "담당자" : "이름"}>
            {profile.managerName}
          </KvRow>
        )}
        {profile?.managerContact && (
          <KvRow label="휴대폰">{profile.managerContact}</KvRow>
        )}
        {sanction && (
          <KvRow label="이용 정지">
            {[
              sanction.reasonLabel,
              sanction.endsOn && `${formatKstMonthDay(sanction.endsOn)}까지`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </KvRow>
        )}
        {isWithdrawn && <KvRow label="상태">탈퇴</KvRow>}
        <KvRow label="스레드">
          <PanelLink to={threadSearchPath(info.name)}>
            {isBrand ? "인플루언서와 나눈 대화" : "브랜드와 나눈 대화"}
          </PanelLink>
        </KvRow>
      </KvList>
      <Works info={info} isWithdrawn={isWithdrawn} />
    </SideBody>
  );
}

/** 계약 · 공구 · 정산을 이름으로 묶어 주는 값은 서버 대기(AJ-55) — 배포본은 건수만 적는다 */
function Works(props: { info: ChannelInfo; isWithdrawn: boolean }) {
  const { info, isWithdrawn } = props;
  const works = useChannelWorks();
  if (works && !isWithdrawn) {
    return works.map((group) => (
      <SideSection key={group.title} title={group.title}>
        <ul>
          {group.items.map((item) => (
            <SideWork key={item.title} {...item} />
          ))}
        </ul>
      </SideSection>
    ));
  }

  const progress = info.progress;
  if (!progress) return null;
  // null은 0이 아니라 「셀 수 없음」이다
  const counts = [
    { label: "진행 중 계약", count: progress.contractSigning },
    { label: "진행 중 공구", count: progress.groupBuyOngoing },
    { label: "중단 예정 공구", count: progress.groupBuySuspensionScheduled },
    { label: "지급 전 정산", count: progress.unsettledCount },
  ];
  const shown = counts.filter((item) => item.count);
  const isAllKnown = [
    progress.contractSigning,
    progress.groupBuyOngoing,
    progress.unsettledCount,
  ].every((count) => count !== null);
  if (shown.length === 0 && !isAllKnown) return null;
  return (
    <SideSection title="진행 중">
      {shown.length === 0 ? (
        <p className="text-[13px] leading-[21px] text-sz-n-600">
          진행 중인 계약, 공구, 정산이 없습니다
        </p>
      ) : (
        <KvList>
          {shown.map((item) => (
            <KvRow key={item.label} label={item.label}>
              {item.count?.toLocaleString()}건
            </KvRow>
          ))}
        </KvList>
      )}
    </SideSection>
  );
}
