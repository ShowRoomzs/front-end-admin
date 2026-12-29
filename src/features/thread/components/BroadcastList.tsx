import {
  SideGroup,
  SideList,
  SideNote,
  SideRow,
} from "@/common/components/Panel/SideList";
import type { BroadcastDraft } from "@/features/thread/hooks/useBroadcastDraft";
import type {
  Broadcast,
  Recipient,
} from "@/features/thread/services/broadcastMock";
import { formatListTime } from "@/features/thread/utils/format";
import { countRecipients } from "@/features/thread/utils/recipients";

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
  broadcasts: Array<Broadcast>;
  draft: BroadcastDraft | null;
  recipients: Array<Recipient>;
  keyword: string;
  isWriting: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onWrite: () => void;
}) {
  const { broadcasts, draft, recipients, keyword, isWriting, selectedId } =
    props;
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
    <SideList scrollKey={keyword}>
      {draft && (
        <SideGroup title="쓰는 중">
          <Row
            title={draft.title || "제목 없음"}
            note={
              countRecipients(
                recipients.filter((item) =>
                  draft.recipientIds.includes(item.id)
                )
              ) || "받는 사람 없음"
            }
            isOn={isWriting}
            onSelect={props.onWrite}
          />
        </SideGroup>
      )}
      {broadcasts.length > 0 && (
        <SideGroup title="보낸 메시지">
          {broadcasts.map((item) => (
            <Row
              key={item.id}
              title={item.title}
              date={formatListTime(item.sentAt)}
              note={[
                countRecipients([...item.readers, ...item.nonReaders]),
                item.nonReaders.length > 0 &&
                  `안 읽음 ${item.nonReaders.length.toLocaleString()}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              isOn={!isWriting && item.id === selectedId}
              onSelect={() => props.onSelect(item.id)}
            />
          ))}
        </SideGroup>
      )}
    </SideList>
  );
}
