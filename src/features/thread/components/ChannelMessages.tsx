import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import Attachments, {
  FILE_CARD_CLASS,
  FileCard,
} from "@/features/thread/components/Attachments";
import ChannelCard, {
  RequestCard,
} from "@/features/thread/components/ChannelCard";
import { DayMark } from "@/features/thread/components/MessageScroll";
import type {
  MessageItem,
  OutgoingMessage,
  ReplyTarget,
} from "@/features/thread/types";
import {
  getExtension,
  getFileIconLabel,
} from "@/features/thread/utils/attachment";
import {
  formatBytes,
  formatTime,
  operatorLabel,
} from "@/features/thread/utils/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** 시안 `.bb` — 상대는 왼쪽 회색, 운영팀은 오른쪽 옅은 파랑 */
function Bubble(props: {
  isMine: boolean;
  label?: string;
  text: string | null;
  files?: ReactNode;
  meta: ReactNode;
}) {
  const { isMine, label, text, files, meta } = props;
  return (
    <div
      className={cn(
        "mb-3.5 flex max-w-[78%] flex-col gap-1",
        isMine ? "ml-auto items-end" : "items-start"
      )}
    >
      {label && (
        <p className="text-[12px] leading-[19px] text-sz-n-600">{label}</p>
      )}
      {text && (
        <p
          className={cn(
            "whitespace-pre-line break-keep rounded-[10px] px-[13px] py-[9px] text-[14px] leading-[22px] text-sz-n-900 [overflow-wrap:anywhere]",
            isMine ? "bg-sz-accent-50" : "bg-sz-n-100"
          )}
        >
          {text}
        </p>
      )}
      {files}
      <p className="text-[12px] leading-[19px] tabular-nums text-sz-n-600">
        {meta}
      </p>
    </div>
  );
}

export default function ChannelMessages(props: {
  messages: Array<MessageItem>;
  outgoing: Array<OutgoingMessage>;
  role: "BRAND" | "INFLUENCER";
  memberPath: string | null;
  /** 상대가 마지막으로 읽은 메시지 번호 */
  lastReadId: number | null;
  reply: ReplyTarget | null;
  /** 보낼 수 없는 채널이면 null */
  onReply: ((reply: ReplyTarget) => void) | null;
  resendingId: number | null;
  onResend: (messageId: number) => void;
  onRetry: (clientMessageId: string) => void;
  onCancel: (clientMessageId: string) => void;
}) {
  const { messages, outgoing, role, memberPath, lastReadId, reply, onReply } =
    props;

  // 「읽음」은 상대가 읽은 운영팀 글 가운데 마지막 것에만, 「안 읽음」은 맨 마지막 글에만 붙인다
  const sentIds = messages
    .filter((message) => message.senderType === "ADMIN")
    .map((message) => message.messageId);
  const readId = sentIds.filter((id) => id <= (lastReadId ?? 0)).at(-1);
  const lastSentId = sentIds.at(-1);
  const readMark = ({ messageId }: MessageItem) =>
    messageId === readId ? (
      "읽음"
    ) : messageId === lastSentId ? (
      <b className="font-semibold text-sz-n-900">안 읽음</b>
    ) : null;

  const renderMessage = (message: MessageItem) => {
    if (message.card) {
      return (
        <ChannelCard
          message={message}
          card={message.card}
          role={role}
          memberPath={memberPath}
          readMark={readMark(message)}
          isResending={props.resendingId === message.messageId}
          onResend={props.onResend}
        />
      );
    }
    const { request } = message;
    if (request) {
      return (
        <RequestCard
          request={request}
          message={message}
          memberPath={memberPath}
          role={role}
          isAnswering={reply?.messageId === message.messageId}
          onAnswer={
            onReply &&
            (() =>
              onReply({ messageId: message.messageId, title: request.label }))
          }
        />
      );
    }
    const isMine = message.senderType === "ADMIN";
    const mark = readMark(message);
    return (
      <Bubble
        isMine={isMine}
        label={message.replyTo ? `${message.replyTo.label}에 답변` : undefined}
        text={message.content}
        files={
          <Attachments
            items={message.attachments}
            className={isMine ? "justify-end" : undefined}
          />
        }
        meta={
          <>
            {[
              isMine ? operatorLabel(message.operatorName) : null,
              formatTime(message.createdAt),
            ]
              .filter(Boolean)
              .join(" · ")}
            {mark && <> · {mark}</>}
          </>
        }
      />
    );
  };

  return (
    <>
      {messages.map((message, index) => (
        <div key={message.messageId}>
          <DayMark
            at={message.createdAt}
            previousAt={messages[index - 1]?.createdAt}
          />
          {renderMessage(message)}
        </div>
      ))}
      {outgoing.map((message) => (
        <Bubble
          key={message.clientMessageId}
          isMine
          label={message.reply ? `${message.reply.title}에 답변` : undefined}
          text={message.content}
          files={message.attachments.map((attachment) => (
            <div key={attachment.localId} className={FILE_CARD_CLASS}>
              <FileCard
                name={attachment.file.name}
                icon={getFileIconLabel(
                  getExtension(attachment.file.name),
                  attachment.attachmentType
                )}
                meta={
                  message.status === "sending" && !attachment.summary
                    ? `올리는 중 ${attachment.progress}%`
                    : formatBytes(attachment.file.size)
                }
              />
            </div>
          ))}
          meta={
            message.status === "sending" ? (
              "보내는 중"
            ) : (
              <span className="flex gap-2.5" role="alert">
                <span className="text-sz-danger-text">보내지 못함</span>
                <button
                  type="button"
                  className={LINK_CLASS}
                  onClick={() => props.onRetry(message.clientMessageId)}
                >
                  다시 보내기
                </button>
                <button
                  type="button"
                  className={LINK_CLASS}
                  onClick={() => props.onCancel(message.clientMessageId)}
                >
                  지우기
                </button>
              </span>
            )
          }
        />
      ))}
    </>
  );
}
