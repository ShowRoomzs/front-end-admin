import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { MessageScroll } from "@/features/thread/components/MessageScroll";
import RecordList from "@/features/thread/components/RecordList";
import { useAllThreadMessages } from "@/features/thread/hooks/useThreadQueries";
import type { IssuePanel } from "@/features/thread/types";

/** 스레드 하나를 처음부터 끝까지 */
export default function Records(props: {
  threadId: number;
  issue: IssuePanel | null;
}) {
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
