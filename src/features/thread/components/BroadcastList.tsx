import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import type { BroadcastDraft } from "@/features/thread/hooks/useBroadcastDraft";
import type { BroadcastItem } from "@/features/thread/broadcastTypes";
import { formatListTime } from "@/features/thread/utils/format";
import { formatRecipientCount } from "@/features/thread/utils/recipients";

function Row(props: {
  title: string;
  date?: string;
  note: string;
  isOn: boolean;
  onSelect: () => void;
}) {
  const { title, date, note, isOn, onSelect } = props;
  return (
    <SideRow
      isOn={isOn}
      onSelect={onSelect}
      className={`px-5 py-3 ${isOn ? "bg-sz-accent-50" : "hover:bg-sz-n-50"}`}
    >
      <span className="flex items-baseline justify-between gap-3 leading-[22px]">
        <b className="truncate text-[14px] font-semibold text-sz-n-900">
          {title}
        </b>
        <span className="shrink-0 text-[13px] tabular-nums text-sz-n-700">
          {date}
        </span>
      </span>
      <span className="block truncate text-[13px] leading-[21px] tabular-nums text-sz-n-700">
        {note}
      </span>
    </SideRow>
  );
}

/** 전체 메시지의 왼쪽 목록 — 쓰는 중 · 보낸 메시지 */
export default function BroadcastList(props: {
  broadcasts: Array<BroadcastItem>;
  draft: BroadcastDraft | null;
  /** 쓰는 중인 글의 받는 사람 — 「브랜드 7곳」 */
  draftRecipients: string;
  keyword: string;
  isWriting: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onWrite: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
}) {
  const { broadcasts, draft, keyword, isWriting, selectedId } = props;
  if (broadcasts.length === 0 && !draft) {
    return (
      <SideNote>
        {keyword
          ? `「${keyword}」에 맞는 것이 없습니다`
          : "보낸 메시지가 없습니다"}
      </SideNote>
    );
  }
  return (
    <SideList
      scrollKey={keyword}
      hasMore={props.hasMore}
      isLoadingMore={props.isLoadingMore}
      onLoadMore={props.onLoadMore}
    >
      {draft && (
        <SideGroup title="쓰는 중">
          <Row
            title={draft.title || "제목 없음"}
            note={props.draftRecipients || "받는 사람 없음"}
            isOn={isWriting}
            onSelect={props.onWrite}
          />
        </SideGroup>
      )}
      {broadcasts.length > 0 && (
        <SideGroup title="보낸 메시지">
          {broadcasts.map((item) => (
            <Row
              key={item.broadcastId}
              title={item.title}
              date={formatListTime(item.sentAt)}
              note={[
                formatRecipientCount(item.brandCount, item.influencerCount),
                item.unreadCount > 0 &&
                  `안 읽음 ${item.unreadCount.toLocaleString()}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              isOn={!isWriting && item.broadcastId === selectedId}
              onSelect={() => props.onSelect(item.broadcastId)}
            />
          ))}
        </SideGroup>
      )}
    </SideList>
  );
}
