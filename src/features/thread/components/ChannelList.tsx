import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import type { ChannelListItem } from "@/features/thread/types";
import { formatListTime } from "@/features/thread/utils/format";

function ChannelRow(props: {
  item: ChannelListItem;
  isOn: boolean;
  onSelect: (item: ChannelListItem) => void;
}) {
  const { item, isOn, onSelect } = props;
  const request = item.awaiting ? item.awaitingRequest : null;
  const preview = request
    ? [request.label, request.targetName].filter(Boolean).join(" · ")
    : item.lastMessageAt
      ? `${item.lastMessageByOperator ? "운영팀: " : ""}${item.lastMessagePreview ?? ""}`
      : "아직 나눈 대화가 없습니다";
  return (
    <SideRow
      isOn={isOn}
      onSelect={() => onSelect(item)}
      className={`px-5 py-3 ${isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"}`}
    >
      <span className="flex items-baseline justify-between gap-3 leading-[22px]">
        <b className="truncate text-[14px] font-semibold text-sz-n-900">
          {item.name}
        </b>
        <span className="shrink-0 text-[13px] tabular-nums text-sz-n-700">
          {/* 답할 것은 기다리기 시작한 때를 보인다 */}
          {formatListTime(
            (item.awaiting && item.awaitingSince) || item.lastMessageAt
          )}
        </span>
      </span>
      <span className="block truncate text-[13px] leading-[21px] text-sz-n-700">
        {preview}
      </span>
    </SideRow>
  );
}

export interface ChannelGroups {
  waiting: Array<ChannelListItem>;
  recent: Array<ChannelListItem>;
}

/** 구분 하나의 목록 — 기다리는 채널(오래된 순)과 최근 대화 */
export function ChannelList(props: {
  tab: string;
  groups: ChannelGroups;
  /** 이어 받기 전까지의 수가 아니라 기다리는 채널 전체 수 */
  waitingCount: number;
  selectedId: number | null;
  onSelect: (item: ChannelListItem) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { tab, groups, waitingCount, selectedId, onSelect, ...more } = props;
  const renderRow = (item: ChannelListItem) => (
    <ChannelRow
      key={item.threadId}
      item={item}
      isOn={item.threadId === selectedId}
      onSelect={onSelect}
    />
  );
  return (
    <SideList scrollKey={tab} {...more}>
      <SideGroup title="답할 것" count={waitingCount}>
        {groups.waiting.length === 0 && (
          <p className="px-5 pb-3.5 pt-1 text-[13px] leading-5 text-sz-n-600">
            답할 것이 없습니다
          </p>
        )}
        {groups.waiting.map(renderRow)}
      </SideGroup>
      {groups.recent.length > 0 && (
        <SideGroup title="최근 대화">{groups.recent.map(renderRow)}</SideGroup>
      )}
    </SideList>
  );
}

/** 검색 결과 — 브랜드와 인플루언서를 함께 */
export function ChannelSearchList(props: {
  keyword: string;
  brands: Array<ChannelListItem>;
  influencers: Array<ChannelListItem>;
  /** 이어 받기 전까지의 수가 아니라 찾은 전체 수 */
  counts: { brand: number; influencer: number };
  selectedId: number | null;
  onSelect: (item: ChannelListItem) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { keyword, brands, influencers, counts, selectedId, onSelect } = props;
  const { hasMore, isLoadingMore, onLoadMore } = props;
  const groups = [
    { title: "브랜드", items: brands, count: counts.brand },
    { title: "인플루언서", items: influencers, count: counts.influencer },
  ].filter((group) => group.items.length > 0);
  if (groups.length === 0) {
    return <SideNote>「{keyword}」에 맞는 것이 없습니다</SideNote>;
  }
  return (
    <SideList
      scrollKey={keyword}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      onLoadMore={onLoadMore}
    >
      {groups.map((group) => (
        <SideGroup key={group.title} title={group.title} count={group.count}>
          {group.items.map((item) => (
            <ChannelRow
              key={item.threadId}
              item={item}
              isOn={item.threadId === selectedId}
              onSelect={onSelect}
            />
          ))}
        </SideGroup>
      ))}
    </SideList>
  );
}
