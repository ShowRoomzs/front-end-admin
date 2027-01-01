import { KvList, KvRow, PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import { formatDateOnly } from "@/common/utils/formatDate";
import ReasonList from "@/features/thread/components/ReasonList";
import Records from "@/features/thread/components/Records";
import {
  MemberLinks,
  PaneHead,
  SideBody,
  SideSection,
  SideTitle,
  SideWork,
  ViewLogs,
} from "@/features/thread/components/SideBlocks";
import { WorkNote } from "@/features/thread/components/WorkNote";
import {
  BRAND_MEMBER_DETAIL_PATH,
  INFLUENCER_MEMBER_DETAIL_PATH,
  READ_REASON_LABEL,
  THREAD_READ_REASONS,
} from "@/features/thread/constants/params";
import {
  useGetChannelInfo,
  usePairThreads,
} from "@/features/thread/hooks/useThreadQueries";
import { useViewSession } from "@/features/thread/hooks/useViewSession";
import type { PairInfo, PairThreadItem } from "@/features/thread/types";
import {
  formatKstMonthDay,
  formatListTime,
} from "@/features/thread/utils/format";
import { workPath } from "@/features/thread/utils/workPath";
import type { ReactNode } from "react";

/** 「스레드」 — 두 사람의 스레드를 찾아 사유를 고르고 읽는다 */
export default function PairPanels(props: {
  toolbar: ReactNode;
  keyword: string;
  selectedParam: number | null;
  onSelect: (id: number) => void;
}) {
  const { toolbar, keyword, selectedParam, onSelect } = props;
  const list = usePairThreads(keyword);
  const { items } = list;
  const infoQuery = useGetChannelInfo(selectedParam);
  const pair = infoQuery.data?.pair;

  return (
    <>
      <PanelMain>
        {toolbar}
        {list.isLoading ? (
          <SideNote>불러오는 중</SideNote>
        ) : list.isError && items.length === 0 ? (
          <PanelEmpty
            title="불러오지 못했습니다"
            action={
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => void list.refetch()}
              >
                다시 시도
              </button>
            }
          />
        ) : items.length === 0 ? (
          <SideNote>
            {keyword
              ? `「${keyword}」에 맞는 것이 없습니다`
              : "최근에 본 스레드가 없습니다"}
          </SideNote>
        ) : (
          <SideList
            scrollKey={keyword}
            hasMore={list.hasNextPage}
            isLoadingMore={list.isFetchingNextPage}
            onLoadMore={() => void list.fetchNextPage()}
          >
            <SideGroup
              title={keyword ? "찾은 스레드" : "최근에 본 스레드"}
              count={keyword ? list.total : undefined}
            >
              {items.map((item) => (
                <PairRow
                  key={item.threadId}
                  item={item}
                  isRecent={!keyword}
                  isOn={item.threadId === selectedParam}
                  onSelect={onSelect}
                />
              ))}
            </SideGroup>
          </SideList>
        )}
      </PanelMain>
      {pair && selectedParam !== null ? (
        <PairDetail key={selectedParam} threadId={selectedParam} pair={pair} />
      ) : (
        <>
          <PanelMain hasLeftLine>
            {selectedParam !== null ? (
              <PanelEmpty>
                {infoQuery.isLoading
                  ? "불러오는 중"
                  : "볼 수 없는 스레드입니다"}
              </PanelEmpty>
            ) : (
              (!keyword || items.length > 0) && (
                <PanelEmpty>
                  {keyword
                    ? "왼쪽에서 스레드를 고르세요"
                    : "브랜드, 쇼룸, 공구 이름이나 계약번호로 찾으세요"}
                </PanelEmpty>
              )
            )}
          </PanelMain>
          <PanelSide>{null}</PanelSide>
        </>
      )}
    </>
  );
}

const pairName = (pair: { brandName: string; showroomName: string }) =>
  `${pair.brandName} · ${pair.showroomName}`;

function PairRow(props: {
  item: PairThreadItem;
  /** 「최근에 본 스레드」 — 본 사람과 사유를 적는다 */
  isRecent: boolean;
  isOn: boolean;
  onSelect: (id: number) => void;
}) {
  const { item, isRecent, isOn, onSelect } = props;
  const { lastView } = item;
  const foundNote =
    !item.connected && item.disconnectedAt
      ? `${formatKstMonthDay(item.disconnectedAt)} 연결 종료`
      : item.groupBuyTitles.join(", ") || "판매 중인 공구 없음";
  return (
    <SideRow
      isOn={isOn}
      onSelect={() => onSelect(item.threadId)}
      className={`px-5 py-3 ${isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"}`}
    >
      <span className="flex items-baseline justify-between gap-3 leading-[22px]">
        <b className="truncate text-[14px] font-semibold text-sz-n-900">
          {pairName(item)}
        </b>
        {isRecent && lastView && (
          <span className="shrink-0 text-[13px] tabular-nums text-sz-n-700">
            {formatListTime(lastView.viewedAt)}
          </span>
        )}
      </span>
      <span className="block truncate text-[13px] leading-[21px] text-sz-n-700">
        {isRecent && lastView
          ? `${lastView.operatorName} · ${READ_REASON_LABEL[lastView.reason] ?? lastView.reasonLabel}`
          : foundNote}
      </span>
    </SideRow>
  );
}

function PairDetail(props: { threadId: number; pair: PairInfo }) {
  const { threadId, pair } = props;
  const view = useViewSession(threadId);

  return (
    <>
      <PanelMain hasLeftLine>
        <PaneHead title={pairName(pair)}>
          {view.isOpen && (
            <button type="button" className={PANEL_BTN} onClick={view.close}>
              스레드 닫기
            </button>
          )}
        </PaneHead>
        {view.isOpen ? (
          <Records threadId={threadId} issue={null} />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
            <h3 className="mb-1 pt-5 text-[16px] font-semibold leading-6 text-sz-n-900">
              스레드 열람 사유
            </h3>
            <ReasonList
              reasons={THREAD_READ_REASONS}
              isPending={view.isOpening}
              onPick={(reason) => view.open(reason)}
            />
          </div>
        )}
      </PanelMain>
      <PanelSide>
        <SideBody>
          <SideTitle>{pair.connected ? "연결 중" : "연결 종료"}</SideTitle>
          <KvList>
            {pair.connectedAt && (
              <KvRow label="연결일">{formatDateOnly(pair.connectedAt)}</KvRow>
            )}
            {pair.disconnectedAt && (
              <KvRow label="종료일">
                {formatDateOnly(pair.disconnectedAt)}
              </KvRow>
            )}
            {pair.deletesOn && (
              <KvRow label="삭제 예정">
                {pair.deletesOn.replaceAll("-", ".")}
              </KvRow>
            )}
            <KvRow label="브랜드">
              <MemberLinks
                name={pair.brandName}
                path={`${BRAND_MEMBER_DETAIL_PATH}/${pair.marketId}`}
                channelId={pair.brandChannelThreadId}
              />
            </KvRow>
            <KvRow label="인플루언서">
              <MemberLinks
                name={pair.showroomName}
                path={`${INFLUENCER_MEMBER_DETAIL_PATH}/${pair.creatorId}`}
                channelId={pair.creatorChannelThreadId}
              />
            </KvRow>
          </KvList>
          {pair.groupBuys.length > 0 && (
            <SideSection title="두 사람의 공구">
              <ul>
                {pair.groupBuys.map((item) => (
                  <SideWork
                    key={`${item.stage}-${item.id}`}
                    title={item.title}
                    to={workPath(item)}
                    note={<WorkNote item={item} />}
                  />
                ))}
              </ul>
            </SideSection>
          )}
          <ViewLogs logs={pair.threadViews} />
        </SideBody>
      </PanelSide>
    </>
  );
}
