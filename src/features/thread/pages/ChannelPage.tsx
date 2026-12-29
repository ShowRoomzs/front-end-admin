import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelSide } from "@/common/components/Panel/PanelSide";
import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import {
  FOCUS_RING_INSET,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { PanelToolbar } from "@/common/components/Panel/PanelToolbar";
import { SideNote } from "@/common/components/Panel/SideList";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import BroadcastEditor from "@/features/thread/components/BroadcastEditor";
import BroadcastList from "@/features/thread/components/BroadcastList";
import BroadcastView from "@/features/thread/components/BroadcastView";
import {
  ChannelList,
  ChannelSearchList,
  type ChannelGroups,
} from "@/features/thread/components/ChannelList";
import ChannelPane, {
  type ComposeState,
} from "@/features/thread/components/ChannelPane";
import ChannelSide from "@/features/thread/components/ChannelSide";
import {
  ISSUE_PAGE_PATH,
  threadSearchPath,
  type ChannelTab,
} from "@/features/thread/constants/params";
import { useBroadcastDraft } from "@/features/thread/hooks/useBroadcastDraft";
import {
  useBroadcastRecipients,
  useBroadcasts,
  useChannelExtras,
} from "@/features/thread/hooks/useChannelExtras";
import { useGetThreadSummary } from "@/features/thread/hooks/useGetThreadSummary";
import { useOutgoingMessages } from "@/features/thread/hooks/useOutgoingMessages";
import {
  useGetChannelInfo,
  useGetChannelList,
} from "@/features/thread/hooks/useThreadQueries";
import { channelMock } from "@/features/thread/services/channelMock";
import type { ChannelListItem } from "@/features/thread/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Navigate, useSearchParams } from "react-router-dom";

const NO_COMPOSE: ComposeState = { files: [], reply: null };

type PageTab = ChannelTab | "broadcast";

/** 운영팀 채널(시안 20a) — 브랜드 · 인플루언서와의 대화와 전체 메시지 */
export default function ChannelPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword") ?? "";
  const tabParam = searchParams.get("tab");
  const rawThreadId = Number(searchParams.get("threadId"));
  const threadParam =
    Number.isInteger(rawThreadId) && rawThreadId > 0 ? rawThreadId : null;

  const linked = useGetChannelInfo(threadParam);
  const linkedTab = linked.data?.tab;
  const isBroadcast = tabParam === "broadcast";
  const tab: ChannelTab =
    tabParam === "BRAND" || tabParam === "INFLUENCER"
      ? tabParam
      : linkedTab === "INFLUENCER"
        ? "INFLUENCER"
        : "BRAND";

  const update = useCallback(
    (patch: Record<string, string | null>, replace = false) => {
      const next = new URLSearchParams(window.location.search);
      Object.entries(patch).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      setSearchParams(next, { replace });
    },
    [setSearchParams]
  );

  const { data: summary } = useGetThreadSummary();
  const writer = useBroadcastDraft();

  // 이 화면이 아닌 스레드로 들어온 옛 링크 — 이슈는 이슈로, 두 사람의 스레드는 찾기로
  if (tabParam === "ISSUE" || linkedTab === "ISSUE") {
    return (
      <Navigate
        to={`${ISSUE_PAGE_PATH}${threadParam ? `?sel=${threadParam}` : ""}`}
        replace
      />
    );
  }
  if (linked.data && linkedTab === null) {
    return (
      <Navigate
        to={threadSearchPath(linked.data.pair?.brandName ?? linked.data.name)}
        replace
      />
    );
  }

  const openBroadcast = (patch: Record<string, string | null> = {}) =>
    update({
      tab: "broadcast",
      threadId: null,
      keyword: null,
      message: null,
      write: null,
      ...patch,
    });
  const handleWrite = () => {
    if (!writer.draft) writer.update({});
    openBroadcast({ write: "1" });
  };
  const handleTabChange = (next: PageTab) =>
    next === "broadcast"
      ? openBroadcast()
      : update({
          tab: next,
          keyword: null,
          threadId: null,
          message: null,
          write: null,
        });

  const toolbar = (
    <PanelToolbar<ChannelTab>
      tabs={[
        {
          value: "BRAND",
          label: "브랜드",
          count: summary?.brand.unreadCount,
        },
        {
          value: "INFLUENCER",
          label: "인플루언서",
          count: summary?.influencer.unreadCount,
        },
      ]}
      value={(isBroadcast ? "" : tab) as ChannelTab}
      onChange={handleTabChange}
    >
      <button
        type="button"
        aria-pressed={isBroadcast}
        onClick={() => handleTabChange("broadcast")}
        className={`h-7 cursor-pointer whitespace-nowrap rounded-[6px] px-2 ${FOCUS_RING_INSET} ${
          isBroadcast
            ? "font-semibold text-sz-accent-600 hover:bg-sz-accent-50"
            : "text-sz-n-600 hover:bg-sz-n-100 hover:text-sz-n-900"
        }`}
      >
        전체 메시지
      </button>
    </PanelToolbar>
  );

  return (
    <>
      <PageTitleBar title="운영팀 채널">
        <PanelSearch
          key={`${isBroadcast}|${keyword}`}
          keyword={keyword}
          placeholder={isBroadcast ? "제목 · 내용" : "브랜드 · 쇼룸"}
          ariaLabel="운영팀 채널 검색"
          onSearch={(next) =>
            update({ keyword: next, message: null, write: null })
          }
        />
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!DEV_MOCK_ENABLED}
          title={DEV_MOCK_ENABLED ? undefined : "준비 중"}
          onClick={handleWrite}
        >
          전체 메시지 쓰기{!DEV_MOCK_ENABLED && " · 준비 중"}
        </button>
      </PageTitleBar>
      <SplitPanel layout="three">
        {isBroadcast ? (
          <BroadcastPanels
            toolbar={toolbar}
            keyword={keyword}
            writer={writer}
            isWriting={searchParams.has("write") && writer.draft !== null}
            messageId={Number(searchParams.get("message")) || null}
            onWrite={handleWrite}
            onSelect={(id) =>
              update({ message: id ? String(id) : null, write: null }, true)
            }
            onOpenChannel={(kind, name) =>
              update({
                tab: kind,
                keyword: name,
                message: null,
                write: null,
                threadId: null,
              })
            }
          />
        ) : (
          <ChannelPanels
            toolbar={toolbar}
            tab={tab}
            isTabKnown={
              tabParam !== null || threadParam === null || !linked.isLoading
            }
            keyword={keyword}
            threadParam={threadParam}
            totalUnread={
              (tab === "BRAND" ? summary?.brand : summary?.influencer)
                ?.unreadCount ?? 0
            }
            onSelect={(id) => update({ tab, threadId: String(id) }, true)}
          />
        )}
      </SplitPanel>
    </>
  );
}

function ChannelPanels(props: {
  toolbar: ReactNode;
  tab: ChannelTab;
  /** `?threadId=`만 받고 들어와 어느 구분인지 찾는 중이면 false */
  isTabKnown: boolean;
  keyword: string;
  threadParam: number | null;
  totalUnread: number;
  onSelect: (threadId: number) => void;
}) {
  const { toolbar, tab, isTabKnown, keyword, threadParam, onSelect } = props;
  const isSearch = keyword !== "";
  const brands = useGetChannelList({
    tab: "BRAND",
    state: "OPEN",
    keyword,
    enabled: isTabKnown && (isSearch || tab === "BRAND"),
  });
  const influencers = useGetChannelList({
    tab: "INFLUENCER",
    state: "OPEN",
    keyword,
    enabled: isTabKnown && (isSearch || tab === "INFLUENCER"),
  });
  const current = tab === "BRAND" ? brands : influencers;
  const extras = useChannelExtras();

  const groups = useMemo<ChannelGroups>(() => {
    const talked = current.items.filter((item) => item.lastMessageAt !== null);
    const isWaiting = (item: ChannelListItem) =>
      channelMock.isWaiting(item, extras) ?? item.unreadCount > 0;
    return {
      waiting: talked
        .filter(isWaiting)
        .sort((a, b) =>
          (a.lastMessageAt ?? "").localeCompare(b.lastMessageAt ?? "")
        ),
      recent: talked.filter((item) => !isWaiting(item)),
    };
  }, [current.items, extras]);

  // 읽지 않은 대화가 뒤쪽에 남아 있으면 위로 모을 수 있게 마저 받는다
  const loadedUnread = current.items.reduce(
    (sum, item) => sum + item.unreadCount,
    0
  );
  const { hasNextPage, isFetchingNextPage, fetchNextPage, isError } = current;
  const isUnreadLeft = loadedUnread < props.totalUnread;
  useEffect(() => {
    if (isSearch || isError) return;
    if (isUnreadLeft && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [
    isSearch,
    isError,
    isUnreadLeft,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  ]);

  // 저절로 연 첫 채널은 목록이 다시 정렬돼도 그대로 둔다
  const [auto, setAuto] = useState<{ tab: ChannelTab; id: number } | null>(
    null
  );
  const firstId =
    groups.waiting[0]?.threadId ?? groups.recent[0]?.threadId ?? null;
  if (threadParam !== null) {
    if (auto?.tab !== tab || auto.id !== threadParam) {
      setAuto({ tab, id: threadParam });
    }
  } else if (!isSearch && auto?.tab !== tab && firstId !== null) {
    if (!current.isPlaceholderData) setAuto({ tab, id: firstId });
  }
  // 다른 화면에서 이름으로 찾아 들어왔으면 그 채널을 연다
  const named = current.items.find((item) => item.name === keyword);
  if (isSearch && threadParam === null && auto === null && named) {
    setAuto({ tab, id: named.threadId });
  }
  const selectedId = threadParam ?? (auto?.tab === tab ? auto.id : null);

  const infoQuery = useGetChannelInfo(selectedId);
  const info = infoQuery.data;
  const outbox = useOutgoingMessages(selectedId);
  const [composes, setComposes] = useState<Record<number, ComposeState>>({});

  const lists = isSearch ? [brands, influencers] : [current];
  const isLoading = !isTabKnown || lists.some((list) => list.isLoading);
  const failed = lists.find((list) => list.isError && list.items.length === 0);
  const nextList = lists.find((list) => list.hasNextPage);
  const more = {
    hasMore: nextList !== undefined,
    isLoadingMore: lists.some((list) => list.isFetchingNextPage),
    onLoadMore: () => void nextList?.fetchNextPage(),
  };
  const countOf = (list: typeof brands) =>
    list.data?.pages[0]?.pageInfo.totalResults ?? list.items.length;

  return (
    <>
      <PanelMain>
        {toolbar}
        {isLoading ? (
          <SideNote>불러오는 중</SideNote>
        ) : failed ? (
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
        ) : isSearch ? (
          <ChannelSearchList
            keyword={keyword}
            brands={brands.items}
            influencers={influencers.items}
            counts={{
              brand: countOf(brands),
              influencer: countOf(influencers),
            }}
            selectedId={selectedId}
            onSelect={(item) => onSelect(item.threadId)}
            {...more}
          />
        ) : (
          <ChannelList
            tab={tab}
            groups={groups}
            selectedId={selectedId}
            onSelect={(item) => onSelect(item.threadId)}
            {...more}
          />
        )}
      </PanelMain>
      <PanelMain hasLeftLine>
        {info ? (
          <ChannelPane
            key={info.threadId}
            info={info}
            isPicked={threadParam === info.threadId}
            compose={composes[info.threadId] ?? NO_COMPOSE}
            onComposeChange={(patch) =>
              setComposes((prev) => ({
                ...prev,
                [info.threadId]: {
                  ...(prev[info.threadId] ?? NO_COMPOSE),
                  ...patch,
                },
              }))
            }
            outbox={outbox}
            onSent={() => onSelect(info.threadId)}
          />
        ) : infoQuery.isError ? (
          <PanelEmpty title="채널을 열 수 없습니다">
            없는 채널이거나 볼 수 없는 채널입니다
          </PanelEmpty>
        ) : (
          <PanelEmpty>
            {selectedId !== null || isLoading
              ? "불러오는 중"
              : "왼쪽에서 채널을 고르세요"}
          </PanelEmpty>
        )}
      </PanelMain>
      <PanelSide>{info && <ChannelSide info={info} />}</PanelSide>
    </>
  );
}

/** 전체 메시지 — 서버 대기(AJ-52). 배포본은 안내 한 줄만 보인다 */
function BroadcastPanels(props: {
  toolbar: ReactNode;
  keyword: string;
  writer: ReturnType<typeof useBroadcastDraft>;
  isWriting: boolean;
  messageId: number | null;
  onWrite: () => void;
  onSelect: (id: number | null) => void;
  onOpenChannel: (kind: ChannelTab, name: string) => void;
}) {
  const { toolbar, keyword, writer, isWriting, messageId, onSelect } = props;
  const list = useBroadcasts();
  const recipients = useBroadcastRecipients() ?? [];
  const shown = (list ?? []).filter(
    (item) => item.title.includes(keyword) || item.content.includes(keyword)
  );
  const selected =
    list?.find((item) => item.id === messageId) ?? shown[0] ?? null;

  if (!DEV_MOCK_ENABLED) {
    return (
      <>
        <PanelMain>
          {toolbar}
          <SideNote>전체 메시지는 준비 중입니다</SideNote>
        </PanelMain>
        <PanelMain hasLeftLine>{null}</PanelMain>
        <PanelSide>{null}</PanelSide>
      </>
    );
  }

  return (
    <>
      <PanelMain>
        {toolbar}
        {list && (
          <BroadcastList
            broadcasts={shown}
            draft={writer.draft}
            recipients={recipients}
            keyword={keyword}
            isWriting={isWriting}
            selectedId={selected?.id ?? null}
            onSelect={onSelect}
            onWrite={props.onWrite}
          />
        )}
      </PanelMain>
      {isWriting ? (
        <BroadcastEditor
          writer={writer}
          recipients={recipients}
          onCancel={() => {
            writer.discard();
            onSelect(null);
          }}
          onSent={(id) => {
            writer.discard();
            onSelect(id);
          }}
        />
      ) : selected ? (
        <BroadcastView
          key={selected.id}
          broadcast={selected}
          onOpenChannel={(recipient) =>
            props.onOpenChannel(recipient.kind, recipient.name)
          }
        />
      ) : (
        <>
          <PanelMain hasLeftLine>
            {list && !keyword && (
              <PanelEmpty>
                브랜드와 인플루언서 여러 곳에 한 번에 보낼 수 있습니다
              </PanelEmpty>
            )}
          </PanelMain>
          <PanelSide>{null}</PanelSide>
        </>
      )}
    </>
  );
}
