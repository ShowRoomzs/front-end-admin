import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import { DueText } from "@/common/components/Panel/DueText";
import { useIssueInfos } from "@/features/thread/hooks/useThreadQueries";
import type { ChannelListItem, IssuePanel } from "@/features/thread/types";
import { formatListTime } from "@/features/thread/utils/format";
import { issueTitle, ORIGINAL_RESULT } from "@/features/thread/utils/issue";

function IssueRow(props: {
  item: ChannelListItem;
  panel: IssuePanel | undefined;
  isOn: boolean;
  onSelect: (threadId: number) => void;
}) {
  const { item, panel, isOn, onSelect } = props;
  const { issue } = item;
  if (!issue) return null;
  const isOpen = issue.status === "OPEN";
  return (
    <SideRow
      isOn={isOn}
      onSelect={() => onSelect(item.threadId)}
      className={`px-5 py-3 text-[13px] leading-[21px] ${isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"}`}
    >
      <span className="flex items-baseline justify-between gap-3 leading-[21px]">
        <b className="truncate text-[14px] font-semibold text-sz-n-900">
          {item.name}
        </b>
        <span className="shrink-0 tabular-nums text-sz-n-700">
          {isOpen ? (
            <DueText dueAt={issue.deadlineAt} unit="business" />
          ) : (
            formatListTime(panel?.closedAt ?? item.lastMessageAt)
          )}
        </span>
      </span>
      <span className="block truncate text-sz-n-600">
        {issue.brandName} · {issue.showroomName}
      </span>
      <span className="block truncate text-sz-n-900">
        {ORIGINAL_RESULT[issue.status] ??
          (panel ? issueTitle(panel) : issue.badgeLabel)}
      </span>
    </SideRow>
  );
}

/** 왼쪽 — 진행 중(기한이 가까운 순)과 종료를 한 목록에 */
export default function IssueList(props: {
  open: Array<ChannelListItem>;
  closed: Array<ChannelListItem>;
  /** 이어 받기 전까지의 수가 아니라 전체 수 */
  closedCount: number;
  keyword: string;
  selectedId: number | null;
  onSelect: (threadId: number) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { open, closed, closedCount, keyword, selectedId, onSelect } = props;
  const { hasMore, isLoadingMore, onLoadMore } = props;
  // 답할 쪽과 합의 금액은 목록에 없어 그 줄만 상세를 함께 받는다(AJ-47)
  const infos = useIssueInfos(
    [...open, ...closed.filter((item) => item.issue?.status === "AGREED")].map(
      (item) => item.threadId
    )
  );
  if (keyword && open.length + closed.length === 0) {
    return <SideNote>「{keyword}」에 맞는 이슈가 없습니다</SideNote>;
  }
  const renderRow = (item: ChannelListItem) => (
    <IssueRow
      key={item.threadId}
      item={item}
      panel={infos.get(item.threadId)}
      isOn={item.threadId === selectedId}
      onSelect={onSelect}
    />
  );
  return (
    <SideList
      scrollKey={keyword}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      onLoadMore={onLoadMore}
    >
      {(open.length > 0 || !keyword) && (
        <SideGroup title="진행 중" count={open.length}>
          {open.length === 0 && (
            <p className="px-5 pb-3.5 pt-1 text-[13px] leading-5 text-sz-n-600">
              진행 중인 이슈가 없습니다
            </p>
          )}
          {open.map(renderRow)}
        </SideGroup>
      )}
      {closed.length > 0 && (
        <SideGroup title="종료" count={closedCount}>
          {closed.map(renderRow)}
        </SideGroup>
      )}
    </SideList>
  );
}
