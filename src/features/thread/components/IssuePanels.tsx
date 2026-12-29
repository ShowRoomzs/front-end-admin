import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { SideNote } from "@/common/components/Panel/SideList";
import { PanelMain } from "@/common/components/Panel/SplitPanel";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import IssueList from "@/features/thread/components/IssueList";
import IssueSide from "@/features/thread/components/IssueSide";
import { MessageScroll } from "@/features/thread/components/MessageScroll";
import ReasonList from "@/features/thread/components/ReasonList";
import RecordList from "@/features/thread/components/RecordList";
import { PaneHead } from "@/features/thread/components/SideBlocks";
import { ISSUE_READ_REASONS } from "@/features/thread/constants/params";
import {
  useMockAction,
  useViewLogs,
} from "@/features/thread/hooks/useChannelExtras";
import { useMarkThreadRead } from "@/features/thread/hooks/useMarkThreadRead";
import { useRefreshInfoOnNewCard } from "@/features/thread/hooks/useRefreshInfoOnNewCard";
import {
  useAllThreadMessages,
  useGetChannelInfo,
  useGetChannelList,
} from "@/features/thread/hooks/useThreadQueries";
import { pairMock } from "@/features/thread/services/pairMock";
import type { IssuePanel } from "@/features/thread/types";
import { collectProposals } from "@/features/thread/utils/issue";
import { useEffect, useMemo, useState } from "react";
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
  const open = useMemo(
    () =>
      [...openList.items].sort((a, b) =>
        (a.issue?.deadlineAt ?? "").localeCompare(b.issue?.deadlineAt ?? "")
      ),
    [openList.items]
  );
  // 기한이 가까운 순으로 보이려면 진행 중은 모두 받아야 한다(서버 순서는 최근 메시지 순 · AJ-47)
  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = openList;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);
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
            closed={closedList.items}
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
  const [isPairOpen, setIsPairOpen] = useState(false);
  const query = useAllThreadMessages(threadId);
  const { messages } = query;
  const lastId = messages.at(-1)?.messageId ?? null;
  useMarkThreadRead(threadId, lastId);
  useRefreshInfoOnNewCard(threadId, messages);
  const proposals = useMemo(
    () => collectProposals(issue, messages),
    [issue, messages]
  );
  const logKey = `thread-${pairThreadId}`;
  const logs = useViewLogs(logKey);
  const { mutate, isPending } = useMockAction<void>();

  return (
    <>
      <PanelMain hasLeftLine>
        <PaneHead
          title={
            isPairOpen
              ? `${issue.brand.name} · ${issue.influencer.name} 스레드`
              : issue.groupBuy.title
          }
        >
          {pairThreadId !== null &&
            (isPairOpen ? (
              <button
                type="button"
                className={PANEL_BTN}
                onClick={() => setIsPairOpen(false)}
              >
                스레드 닫기
              </button>
            ) : (
              // 누가 왜 봤는지 남기는 서버가 없어 배포본에서는 열지 않는다(AJ-48)
              <button
                type="button"
                className={PANEL_BTN}
                disabled={!DEV_MOCK_ENABLED}
                title={DEV_MOCK_ENABLED ? undefined : "준비 중"}
                onClick={() => setIsPicking(true)}
              >
                스레드 보기{!DEV_MOCK_ENABLED && " · 준비 중"}
              </button>
            ))}
        </PaneHead>
        {isPairOpen && pairThreadId !== null ? (
          <Records key="pair" threadId={pairThreadId} issue={null} />
        ) : (
          <Records key="issue" threadId={threadId} issue={issue} />
        )}
      </PanelMain>
      <PanelSide>
        <IssueSide issue={issue} proposals={proposals} logs={logs} />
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
            isPending={isPending}
            onPick={(reason) =>
              mutate(() => pairMock.addLog(logKey, reason), {
                onSuccess: () => {
                  setIsPicking(false);
                  setIsPairOpen(true);
                },
              })
            }
          />
        </ModalShell>
      )}
    </>
  );
}

/** 스레드 하나를 처음부터 끝까지 */
function Records(props: { threadId: number; issue: IssuePanel | null }) {
  const { threadId, issue } = props;
  const query = useAllThreadMessages(threadId);
  const { messages } = query;
  if (query.isLoading) return <PanelEmpty>불러오는 중</PanelEmpty>;
  if (query.isError && messages.length === 0) {
    return (
      <PanelEmpty
        title="불러오지 못했습니다"
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => void query.refetch()}
          >
            다시 시도
          </button>
        }
      />
    );
  }
  return (
    <MessageScroll
      messageCount={messages.length}
      lastMessageId={messages.at(-1)?.messageId ?? null}
      hasOlderMessages={query.hasNextPage}
      isFetchingOlder={query.isFetchingNextPage}
      onLoadOlder={() => void query.fetchNextPage()}
    >
      <RecordList messages={messages} issue={issue} />
    </MessageScroll>
  );
}
