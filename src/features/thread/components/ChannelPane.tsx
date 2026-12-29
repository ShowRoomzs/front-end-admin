import { PanelEmpty } from "@/common/components/Panel/PanelTable";
import { PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import ChannelMessages from "@/features/thread/components/ChannelMessages";
import Composer from "@/features/thread/components/Composer";
import { MessageScroll } from "@/features/thread/components/MessageScroll";
import { TAB_ROLE_LABEL } from "@/features/thread/constants/params";
import {
  useChannelExtras,
  useMockAction,
} from "@/features/thread/hooks/useChannelExtras";
import { useMarkThreadRead } from "@/features/thread/hooks/useMarkThreadRead";
import type { useOutgoingMessages } from "@/features/thread/hooks/useOutgoingMessages";
import { useRefreshInfoOnNewCard } from "@/features/thread/hooks/useRefreshInfoOnNewCard";
import { useResendNotice } from "@/features/thread/hooks/useResendNotice";
import { useGetThreadMessages } from "@/features/thread/hooks/useThreadQueries";
import { channelMock } from "@/features/thread/services/channelMock";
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
  const extras = useChannelExtras();
  const resend = useResendNotice(threadId);
  const confirm = useMockAction<void>();

  const latestIncomingId = useMemo(
    () =>
      messages.filter((message) => message.senderType !== "ADMIN").at(-1)
        ?.messageId ?? null,
    [messages]
  );
  useMarkThreadRead(isPicked ? threadId : null, latestIncomingId);
  useRefreshInfoOnNewCard(threadId, messages);

  // 마지막 글이 상대가 쓴 글일 때만 답할 것이 있다. 안내 카드는 세지 않는다(AJ-50)
  const last = messages.at(-1);
  const isWaiting =
    info.writable &&
    last?.messageType === "TEXT" &&
    last.senderType !== "ADMIN";
  const isConfirmed =
    last !== undefined && extras?.confirmed[threadId] === last.createdAt;

  const handleSend = (content: string) => {
    outbox.send(content, compose.files, compose.reply);
    onComposeChange({ files: [], reply: null });
    onSent();
  };

  return (
    <>
      <div className="flex h-[46px] shrink-0 items-center gap-2 border-b border-sz-n-200 px-6">
        <h2 className="truncate text-[16px] font-semibold text-sz-n-900">
          {info.name}
        </h2>
        <span className="shrink-0 text-[13px] text-sz-n-600">
          {TAB_ROLE_LABEL[role]}
        </span>
        {isWaiting && (
          <button
            type="button"
            className={`${PANEL_BTN} ml-auto`}
            disabled={!DEV_MOCK_ENABLED || confirm.isPending}
            title={DEV_MOCK_ENABLED ? undefined : "준비 중"}
            onClick={() =>
              confirm.mutate(() =>
                channelMock.setConfirmed(
                  threadId,
                  isConfirmed ? null : last.createdAt
                )
              )
            }
          >
            {isConfirmed ? "확인 취소" : "확인 완료"}
            {!DEV_MOCK_ENABLED && " · 준비 중"}
          </button>
        )}
      </div>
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
            extras={extras}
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
        </p>
      )}
    </>
  );
}
