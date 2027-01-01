import { DueLabel } from "@/common/components/Panel/DueText";
import { KvList, KvRow } from "@/common/components/Panel/PanelSide";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import { useFormatDue } from "@/common/hooks/useDue";
import { formatDateOnly } from "@/common/utils/formatDate";
import {
  SideBody,
  SideSection,
  SideTitle,
  SideWork,
} from "@/features/thread/components/SideBlocks";
import {
  CHANGE_REQUEST_PATH,
  CONTRACT_DETAIL_PATH,
  GROUP_BUY_DETAIL_PATH,
  SETTLEMENT_DETAIL_PATH,
  threadSearchPath,
} from "@/features/thread/constants/params";
import type {
  ChannelInfo,
  Ongoing,
  OngoingItem,
} from "@/features/thread/types";
import { formatKstMonthDay } from "@/features/thread/utils/format";
import { memberDetailPath } from "@/features/thread/utils/memberLink";
import { Fragment } from "react";

/** 오른쪽 칸 — 누구인지와 지금 진행 중인 일 */
export default function ChannelSide(props: { info: ChannelInfo }) {
  const { info } = props;
  const { profile, sanction } = info;
  const isBrand = info.tab === "BRAND";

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
        {info.withdrawal && (
          <KvRow label="탈퇴">
            {formatDateOnly(info.withdrawal.withdrawnAt)}
          </KvRow>
        )}
        <KvRow label="스레드">
          <PanelLink to={threadSearchPath(info.name)}>
            {isBrand ? "인플루언서와 나눈 대화" : "브랜드와 나눈 대화"}
          </PanelLink>
        </KvRow>
      </KvList>
      <Works info={info} />
    </SideBody>
  );
}

const WORK_GROUPS: Array<{
  key: keyof Ongoing;
  title: string;
  /** 요청은 종류마다 가는 곳이 다르다 */
  path: string | null;
}> = [
  { key: "requests", title: "요청", path: null },
  { key: "contracts", title: "계약", path: CONTRACT_DETAIL_PATH },
  { key: "groupBuys", title: "공구", path: GROUP_BUY_DETAIL_PATH },
  { key: "settlements", title: "정산", path: SETTLEMENT_DETAIL_PATH },
];

/** 운영자가 할 일이 아닌 단계 — 기한이 가까워도 노랑을 넣지 않는다 */
const MEMBER_STAGES: ReadonlyArray<string> = [
  "SIGNING",
  "SELLING",
  "POST_HIDDEN",
];

/** 「소연 쇼룸 · 판매 중 · 08.19까지」 */
function WorkNote({ item }: { item: OngoingItem }) {
  const formatDue = useFormatDue();
  const { counterpart, stage, stageLabel, dueAt, payDate, note } = item;
  const label = stageLabel ?? (stage === "WITHDRAWAL" ? "승인 대기" : null);
  const due = dueAt && !note ? formatDue(dueAt) : null;
  const isQuiet = due?.tone === "near" && MEMBER_STAGES.includes(stage);
  // 중단 예정과 지급 예정은 기한이 아니라 그 일이 일어나는 날이다
  const date =
    due && stage === "SUSPENSION_SCHEDULED"
      ? due.date
      : !due && payDate && formatKstMonthDay(payDate);
  return [
    counterpart,
    label,
    note ||
      date ||
      (due && <DueLabel due={isQuiet ? { ...due, tone: "normal" } : due} />),
  ]
    .filter(Boolean)
    .map((part, index) => (
      <Fragment key={index}>
        {index > 0 && " · "}
        {part}
      </Fragment>
    ));
}

/** 진행 중인 일 — 요청 · 계약 · 공구 · 정산 */
function Works({ info }: { info: ChannelInfo }) {
  const { ongoing } = info;
  if (!ongoing) return null;
  const groups = WORK_GROUPS.filter(({ key }) => ongoing[key].length > 0);
  if (groups.length === 0) {
    return (
      <SideSection title="진행 중">
        <p className="text-[13px] leading-[21px] text-sz-n-600">
          진행 중인 계약, 공구, 정산이 없습니다
        </p>
      </SideSection>
    );
  }
  const requestPath = (item: OngoingItem) =>
    (item.stage === "WITHDRAWAL" && memberDetailPath(info)) ||
    `${CHANGE_REQUEST_PATH}/${item.id}`;
  return groups.map(({ key, title, path }) => (
    <SideSection key={key} title={title}>
      <ul>
        {ongoing[key].map((item) => (
          <SideWork
            key={`${item.stage}-${item.id}`}
            title={item.title}
            to={path ? `${path}/${item.id}` : requestPath(item)}
            note={<WorkNote item={item} />}
          />
        ))}
      </ul>
    </SideSection>
  ));
}
