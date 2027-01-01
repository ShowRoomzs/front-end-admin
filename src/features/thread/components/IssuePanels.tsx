import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { SideNote } from "@/common/components/Panel/SideList";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import IssueList from "@/features/thread/components/IssueList";
import IssueSide from "@/features/thread/components/IssueSide";
import ReasonList from "@/features/thread/components/ReasonList";
import Records from "@/features/thread/components/Records";
import { PaneHead } from "@/features/thread/components/SideBlocks";
import { ISSUE_READ_REASONS } from "@/features/thread/constants/params";
import { useMarkThreadRead } from "@/features/thread/hooks/useMarkThreadRead";
import { useRefreshInfoOnNewCard } from "@/features/thread/hooks/useRefreshInfoOnNewCard";
import {
  useAllThreadMessages,
  useGetChannelInfo,
  useGetChannelList,
} from "@/features/thread/hooks/useThreadQueries";
import type { IssuePanel } from "@/features/thread/types";
import { useViewSession } from "@/features/thread/hooks/useViewSession";
import { useState } from "react";
import type { ReactNode } from "react";

/** 「이슈」 — 정산 금액을 두고 두 사람이 정하는 기록. 운영팀은 읽기만 한다 */
export default function IssuePanels(props: {
  toolbar: ReactNode;
  keyword: string;
  selectedParam: number | null;
  onSelect: (threadId: number) => void;
}) {
  const { toolbar, keyword, selectedParam, onSelect } = props;
  const openList = useGetChannelList({
    tab: "ISSUE",
    state: "OPEN",
    keyword,
    enabled: true,
  });
  const closedList = useGetChannelList({
    tab: "ISSUE",
    state: "CLOSED",
    keyword,
    enabled: true,
  });
  // 진행 중은 기한이 가까운 순, 종료는 최근 순으로 온다
  const open = openList.items;
  const lists = [openList, closedList];
  const isLoading = lists.some((list) => list.isLoading);
  const isFailed = lists.some((list) => list.isError && !list.items.length);
  const nextList = lists.find((list) => list.hasNextPage);

  // 검색해도 보던 이슈는 그대로 둔다
  const [opened, setOpened] = useState<number | null>(null);
  const firstId = open[0]?.threadId ?? closedList.items[0]?.threadId ?? null;
  const nextOpened = selectedParam ?? opened ?? (isLoading ? null : firstId);
  if (nextOpened !== opened) setOpened(nextOpened);
  const infoQuery = useGetChannelInfo(nextOpened);
  const info = infoQuery.data;

  return (
    <>
      <PanelMain>
        {toolbar}
        {isLoading ? (
          <SideNote>불러오는 중</SideNote>
        ) : isFailed ? (
          <PanelEmpty
            title="불러오지 못했습니다"
            action={
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => lists.forEach((list) => void list.refetch())}
              >
                다시 시도
              </button>
            }
          />
        ) : (
          <IssueList
            open={open}
            closed={openList.hasNextPage ? [] : closedList.items}
            openCount={
              openList.data?.pages[0]?.pageInfo.totalResults ?? open.length
            }
            closedCount={
              closedList.data?.pages[0]?.pageInfo.totalResults ??
              closedList.items.length
            }
            keyword={keyword}
            selectedId={nextOpened}
            onSelect={onSelect}
            hasMore={nextList !== undefined}
            isLoadingMore={lists.some((list) => list.isFetchingNextPage)}
            onLoadMore={() => void nextList?.fetchNextPage()}
          />
        )}
      </PanelMain>
      {info?.issue ? (
        <IssueDetail
          key={info.threadId}
          threadId={info.threadId}
          issue={info.issue}
        />
      ) : (
        <>
          <PanelMain hasLeftLine>
            <PanelEmpty>
              {infoQuery.isError || info
                ? "볼 수 없는 이슈입니다"
                : nextOpened !== null || isLoading
                  ? "불러오는 중"
                  : null}
            </PanelEmpty>
          </PanelMain>
          <PanelSide>{null}</PanelSide>
        </>
      )}
    </>
  );
}

function IssueDetail(props: { threadId: number; issue: IssuePanel }) {
  const { threadId, issue } = props;
  const { pairThreadId } = issue.links;
  const [isPicking, setIsPicking] = useState(false);
  const pair = useViewSession(pairThreadId, threadId);
  const query = useAllThreadMessages(threadId);
  const { messages } = query;
  const lastId = messages.at(-1)?.messageId ?? null;
  useMarkThreadRead(threadId, lastId);
  useRefreshInfoOnNewCard(threadId, messages);

  return (
    <>
      <PanelMain hasLeftLine>
        <PaneHead
          title={
            pair.isOpen
              ? `${issue.brand.name} · ${issue.influencer.name} 스레드`
              : issue.groupBuy.title
          }
        >
          {pairThreadId !== null &&
            (pair.isOpen ? (
              <button type="button" className={PANEL_BTN} onClick={pair.close}>
                스레드 닫기
              </button>
            ) : (
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => setIsPicking(true)}
              >
                스레드 보기
              </button>
            ))}
        </PaneHead>
        {pair.isOpen && pairThreadId !== null ? (
          <Records key="pair" threadId={pairThreadId} issue={null} />
        ) : (
          <Records key="issue" threadId={threadId} issue={issue} />
        )}
      </PanelMain>
      <PanelSide>
        <IssueSide issue={issue} />
      </PanelSide>
      {isPicking && (
        <ModalShell
          isOpen
          title="스레드 열람 사유"
          width={400}
          onClose={() => setIsPicking(false)}
        >
          <ReasonList
            reasons={ISSUE_READ_REASONS}
            isPending={pair.isOpening}
            onPick={(reason) =>
              pair.open(reason, { onSuccess: () => setIsPicking(false) })
            }
          />
        </ModalShell>
      )}
    </>
  );
}
