import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { formatDateOnly } from "@/common/utils/formatDate";
import ChannelMessages from "@/features/thread/components/ChannelMessages";
import Composer from "@/features/thread/components/Composer";
import { PaneHead } from "@/features/thread/components/SideBlocks";
import { MessageScroll } from "@/features/thread/components/MessageScroll";
import { TAB_ROLE_LABEL } from "@/features/thread/constants/params";
import { useConfirmChannel } from "@/features/thread/hooks/useConfirmChannel";
import { useMarkThreadRead } from "@/features/thread/hooks/useMarkThreadRead";
import type { useOutgoingMessages } from "@/features/thread/hooks/useOutgoingMessages";
import { useRefreshInfoOnNewCard } from "@/features/thread/hooks/useRefreshInfoOnNewCard";
import { useResendNotice } from "@/features/thread/hooks/useResendNotice";
import { useGetThreadMessages } from "@/features/thread/hooks/useThreadQueries";
import type { ChannelInfo, ReplyTarget } from "@/features/thread/types";
import { memberDetailPath } from "@/features/thread/utils/memberLink";
import { useMemo } from "react";

/** 보내기 전의 파일과 답변할 요청 — 다른 채널을 보고 와도 남게 화면이 들고 있다 */
export interface ComposeState {
  files: Array<File>;
  reply: ReplyTarget | null;
}

/** 가운데 칸 — 이름 줄 · 대화 · 글 쓰는 칸 */
export default function ChannelPane(props: {
  info: ChannelInfo;
  /** 운영자가 고른 채널만 읽음으로 바꾼다. 저절로 열린 첫 채널은 아직 읽지 않은 것이다 */
  isPicked: boolean;
  compose: ComposeState;
  onComposeChange: (patch: Partial<ComposeState>) => void;
  outbox: ReturnType<typeof useOutgoingMessages>;
  onSent: () => void;
}) {
  const { info, isPicked, compose, onComposeChange, outbox, onSent } = props;
  const { threadId } = info;
  const role = info.tab === "BRAND" ? "BRAND" : "INFLUENCER";
  const query = useGetThreadMessages(threadId);
  const { messages } = query;
  const resend = useResendNotice(threadId);
  const confirm = useConfirmChannel(threadId);

  const latestIncomingId = useMemo(
    () =>
      messages.filter((message) => message.senderType !== "ADMIN").at(-1)
        ?.messageId ?? null,
    [messages]
  );
  useMarkThreadRead(isPicked ? threadId : null, latestIncomingId);
  useRefreshInfoOnNewCard(threadId, messages);

  const last = messages.at(-1);
  const isConfirmed = info.awaiting?.confirmed ?? false;
  // 재발송 요청은 [재발송 알림 보내기]로만 끝낸다
  const isResendOnly = last?.card?.action?.state === "PENDING";

  const handleSend = (content: string) => {
    outbox.send(content, compose.files, compose.reply);
    onComposeChange({ files: [], reply: null });
    onSent();
  };

  return (
    <>
      <PaneHead title={info.name} note={TAB_ROLE_LABEL[role]}>
        {last && !isResendOnly && (isConfirmed || info.awaiting?.awaiting) && (
          <button
            type="button"
            className={PANEL_BTN}
            disabled={confirm.isPending}
            onClick={() =>
              confirm.mutate({ isConfirmed, lastMessageId: last.messageId })
            }
          >
            {isConfirmed ? "확인 취소" : "확인 완료"}
          </button>
        )}
      </PaneHead>
      {query.isLoading ? (
        <PanelEmpty>불러오는 중</PanelEmpty>
      ) : query.isError && messages.length === 0 ? (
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
      ) : messages.length === 0 && outbox.outgoing.length === 0 ? (
        <PanelEmpty>아직 나눈 대화가 없습니다</PanelEmpty>
      ) : (
        <MessageScroll
          messageCount={messages.length}
          lastMessageId={last?.messageId ?? null}
          outgoingCount={outbox.outgoing.length}
          hasOlderMessages={query.hasNextPage}
          isFetchingOlder={query.isFetchingNextPage}
          onLoadOlder={() => void query.fetchNextPage()}
        >
          <ChannelMessages
            messages={messages}
            outgoing={outbox.outgoing}
            role={role}
            memberPath={memberDetailPath(info)}
            lastReadId={query.lastReadId}
            reply={compose.reply}
            onReply={
              info.writable ? (reply) => onComposeChange({ reply }) : null
            }
            resendingId={resend.isPending ? (resend.variables ?? null) : null}
            onResend={resend.mutate}
            onRetry={outbox.retry}
            onCancel={outbox.cancel}
          />
        </MessageScroll>
      )}
      {info.writable ? (
        <Composer
          threadId={threadId}
          files={compose.files}
          onFilesChange={(files) => onComposeChange({ files })}
          reply={compose.reply}
          onReplyCancel={() => onComposeChange({ reply: null })}
          onSend={handleSend}
        />
      ) : (
        <p className="shrink-0 border-t border-sz-n-200 px-6 py-4 text-[13px] leading-5 text-sz-n-700">
          탈퇴한 회원이라 메시지를 보낼 수 없습니다.
          {info.withdrawal &&
            (info.withdrawal.deletedAt
              ? " 대화와 첨부는 지워졌습니다."
              : ` 대화와 첨부는 ${formatDateOnly(info.withdrawal.deletesOn)}에 지워집니다.`)}
        </p>
      )}
    </>
  );
}
