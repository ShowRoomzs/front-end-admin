import {
  MessageBubble,
  OutgoingBubble,
} from "@/features/thread/components/Message/MessageBubble";
import SystemCard, {
  type SystemCardContext,
} from "@/features/thread/components/Message/SystemCard";
import type {
  AttachmentSummary,
  MessageItem,
  OutgoingMessage,
} from "@/features/thread/types";
import { dayKey, formatDayMark } from "@/features/thread/utils/format";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

interface MessageListProps {
  messages: Array<MessageItem>;
  outgoing: Array<OutgoingMessage>;
  isLoading: boolean;
  hasOlderMessages: boolean;
  isFetchingOlder: boolean;
  onLoadOlder: () => void;
  onRetry: (clientMessageId: string) => void;
  onCancel: (clientMessageId: string) => void;
  onClickImage: (images: Array<AttachmentSummary>, index: number) => void;
  onPlayVideo: (attachment: AttachmentSummary) => void;
  cardContext: SystemCardContext;
}

/**
 * 스레드 본문(시안 `.th-body`) — 날짜 구분선 · 말풍선 · 시스템 카드.
 *
 * 스레드를 열면 가장 최근 메시지(맨 아래)에서 시작한다. 첫 화면을 그리기 전에(layout effect) 맨 아래로
 * 내리고, 뒤늦게 커지는 내용(첨부 · 정보 바)이 있어도 사용자가 직접 위로 올리기 전까지는 맨 아래에 붙어 있다.
 * 「맨 아래에 붙어 있음」은 사용자가 **위로** 스크롤했을 때만 풀린다 — 프로그램이 내린 스크롤이나 내용이
 * 커져 생긴 거리로는 풀지 않는다(예전엔 그 거리 때문에 풀려 위쪽에 멈춘 채 열릴 수 있었다).
 *
 * 오래된 메시지는 사용자가 위로 스크롤해 꼭대기 근처에 닿으면 이어 불러온다. 붙인 직후 `scrollHeight`
 * 차이만큼 위치를 보정해 읽던 자리가 밀리지 않게 한다. 새 메시지는 맨 아래에 붙어 있을 때만 따라간다 —
 * 과거 대화를 읽는 중에 폴링으로 끌어내리면 읽던 자리를 잃는다. 운영자가 직접 보낸 메시지는 언제나 따라간다.
 */
export default function MessageList(props: MessageListProps) {
  const {
    messages,
    outgoing,
    isLoading,
    hasOlderMessages,
    isFetchingOlder,
    onLoadOlder,
    onRetry,
    onCancel,
    onClickImage,
    onPlayVideo,
    cardContext,
  } = props;

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  /** 맨 아래를 보고 있는가 — 정보 바를 펼치거나 첨부 이미지가 늦게 커져도 맨 아래에 붙어 있게 한다 */
  const isPinnedToBottom = useRef(true);
  /** 오래된 메시지를 붙이기 직전 높이 — 붙인 뒤 이 차이만큼 내려 읽던 자리를 지킨다 */
  const previousScrollHeight = useRef<number | null>(null);
  /** 첫 메시지 묶음을 맨 아래에 놓았는가 — 그 전에는 이전 메시지를 부르지 않는다 */
  const hasInitialPosition = useRef(false);
  /** 직전 scrollTop — 사용자가 위로 올렸는지(줄었는지) 가린다 */
  const lastScrollTop = useRef(0);
  const previousOutgoingCount = useRef(outgoing.length);
  const fillAttemptLength = useRef<number | null>(null);
  const lastMessageId = messages.at(-1)?.messageId ?? null;

  const scrollToBottom = useCallback(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    element.scrollTop = element.scrollHeight;
    lastScrollTop.current = element.scrollTop;
  }, []);

  // 첫 묶음 · 새 메시지 · 보낸 메시지 — 화면을 그리기 전에 맨 아래로 내려 위쪽이 먼저 보이지 않게 한다
  useLayoutEffect(() => {
    // 운영자가 보낸 말풍선은 어디를 보고 있었든 따라간다
    if (outgoing.length > previousOutgoingCount.current) {
      isPinnedToBottom.current = true;
    }
    previousOutgoingCount.current = outgoing.length;

    if (previousScrollHeight.current !== null) {
      return;
    }
    if (!hasInitialPosition.current) {
      if (messages.length === 0) {
        return;
      }
      hasInitialPosition.current = true;
      isPinnedToBottom.current = true;
    }
    if (isPinnedToBottom.current) {
      scrollToBottom();
    }
  }, [lastMessageId, outgoing.length, messages.length, scrollToBottom]);

  // 오래된 메시지를 붙인 뒤 — 늘어난 높이만큼 내려 읽던 자리를 지킨다
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || previousScrollHeight.current === null || isFetchingOlder) {
      return;
    }
    element.scrollTop = element.scrollHeight - previousScrollHeight.current;
    lastScrollTop.current = element.scrollTop;
    previousScrollHeight.current = null;
  }, [isFetchingOlder, messages.length]);

  // 첫 묶음이 칸을 다 채우지 못하면 스크롤할 수 없어 위로 올릴 길이 없다 — 찰 때까지 이전 메시지를 더 부른다
  useEffect(() => {
    const element = scrollRef.current;
    if (
      !element ||
      !hasInitialPosition.current ||
      !hasOlderMessages ||
      isFetchingOlder ||
      previousScrollHeight.current !== null ||
      // 같은 길이에서 한 번만 — 불러오기가 실패해도 되풀이하지 않는다
      fillAttemptLength.current === messages.length
    ) {
      return;
    }
    if (element.scrollHeight <= element.clientHeight) {
      fillAttemptLength.current = messages.length;
      previousScrollHeight.current = element.scrollHeight;
      onLoadOlder();
    }
  }, [messages.length, hasOlderMessages, isFetchingOlder, onLoadOlder]);

  // 첨부 · 정보 바처럼 뒤늦게 커지는 내용 — 맨 아래에 붙어 있으면 계속 맨 아래
  useEffect(() => {
    const element = scrollRef.current;
    const content = contentRef.current;
    if (!element || !content) {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (isPinnedToBottom.current && previousScrollHeight.current === null) {
        scrollToBottom();
      }
    });
    observer.observe(element);
    observer.observe(content);
    return () => observer.disconnect();
  }, [scrollToBottom]);

  const handleScroll = useCallback(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    const scrollTop = element.scrollTop;
    const movedUp = scrollTop < lastScrollTop.current;
    lastScrollTop.current = scrollTop;
    const distanceFromBottom =
      element.scrollHeight - scrollTop - element.clientHeight;
    if (distanceFromBottom < 120) {
      isPinnedToBottom.current = true;
    } else if (movedUp) {
      isPinnedToBottom.current = false;
    }

    if (
      !movedUp ||
      !hasInitialPosition.current ||
      !hasOlderMessages ||
      isFetchingOlder ||
      previousScrollHeight.current !== null
    ) {
      return;
    }
    if (scrollTop < 80) {
      previousScrollHeight.current = element.scrollHeight;
      onLoadOlder();
    }
  }, [hasOlderMessages, isFetchingOlder, onLoadOlder]);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div
        ref={contentRef}
        className="flex min-h-full flex-col gap-3.5 px-5 py-4"
      >
        {/* 메시지가 적으면 아래로 붙인다(시안 `justify-content:flex-end`) — 스크롤과 함께 쓰려고 여백으로 민다 */}
        <div className="mt-auto" />

        {isFetchingOlder && (
          <div className="shrink-0 self-center text-[11px] text-sz-n-400">
            이전 메시지를 불러오는 중…
          </div>
        )}

        {isLoading && (
          <div className="shrink-0 self-center text-[12px] text-sz-n-400">
            메시지를 불러오는 중…
          </div>
        )}

        {!isLoading && messages.length === 0 && outgoing.length === 0 && (
          <div className="shrink-0 self-center text-[12px] text-sz-n-400">
            아직 주고받은 메시지가 없습니다.
          </div>
        )}

        {messages.map((message, index) => {
          const showDayMark =
            index === 0 ||
            dayKey(message.createdAt) !== dayKey(messages[index - 1].createdAt);
          return (
            <div key={message.messageId} className="contents">
              {showDayMark && (
                <div className="shrink-0 self-center text-[11px] text-sz-n-400">
                  {formatDayMark(message.createdAt)}
                </div>
              )}
              {message.messageType === "SYSTEM" ? (
                <SystemCard message={message} context={cardContext} />
              ) : (
                <MessageBubble
                  message={message}
                  onClickImage={onClickImage}
                  onPlayVideo={onPlayVideo}
                />
              )}
            </div>
          );
        })}

        {outgoing.map((message) => (
          <OutgoingBubble
            key={message.clientMessageId}
            message={message}
            onRetry={() => onRetry(message.clientMessageId)}
            onCancel={() => onCancel(message.clientMessageId)}
          />
        ))}
      </div>
    </div>
  );
}
