import { dayKey, formatDayMark } from "@/features/thread/utils/format";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * 대화 · 기록 스크롤 — 가장 최근(맨 아래)에서 시작한다.
 *
 * 사용자가 직접 위로 올리기 전까지는 맨 아래에 붙어 있다(뒤늦게 커지는 첨부 포함).
 * 위로 올려 꼭대기 근처에 닿으면 이전 메시지를 이어 받고, 늘어난 높이만큼 내려 읽던 자리를 지킨다.
 * 새 메시지는 맨 아래에 있을 때만 따라가고, 운영자가 보낸 메시지는 언제나 따라간다.
 */
export function MessageScroll(props: {
  messageCount: number;
  lastMessageId: number | null;
  /** 보내는 중인 메시지 수 */
  outgoingCount?: number;
  hasOlderMessages: boolean;
  isFetchingOlder: boolean;
  onLoadOlder: () => void;
  children: ReactNode;
}) {
  const {
    messageCount,
    lastMessageId,
    outgoingCount = 0,
    hasOlderMessages,
    isFetchingOlder,
    onLoadOlder,
    children,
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
  const previousOutgoingCount = useRef(outgoingCount);
  const fillAttemptLength = useRef<number | null>(null);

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
    if (outgoingCount > previousOutgoingCount.current) {
      isPinnedToBottom.current = true;
    }
    previousOutgoingCount.current = outgoingCount;

    if (previousScrollHeight.current !== null) {
      return;
    }
    if (!hasInitialPosition.current) {
      if (messageCount === 0) {
        return;
      }
      hasInitialPosition.current = true;
      isPinnedToBottom.current = true;
    }
    if (isPinnedToBottom.current) {
      scrollToBottom();
    }
  }, [lastMessageId, outgoingCount, messageCount, scrollToBottom]);

  // 오래된 메시지를 붙인 뒤 — 늘어난 높이만큼 내려 읽던 자리를 지킨다
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || previousScrollHeight.current === null || isFetchingOlder) {
      return;
    }
    element.scrollTop = element.scrollHeight - previousScrollHeight.current;
    lastScrollTop.current = element.scrollTop;
    previousScrollHeight.current = null;
  }, [isFetchingOlder, messageCount]);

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
      fillAttemptLength.current === messageCount
    ) {
      return;
    }
    if (element.scrollHeight <= element.clientHeight) {
      fillAttemptLength.current = messageCount;
      previousScrollHeight.current = element.scrollHeight;
      onLoadOlder();
    }
  }, [messageCount, hasOlderMessages, isFetchingOlder, onLoadOlder]);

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
      <div ref={contentRef} className="px-6 pb-6 pt-1">
        {isFetchingOlder && (
          <p className="py-2 text-center text-[12px] text-sz-n-600">
            이전 메시지를 불러오는 중
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

/** 시안 `h5` — 「08.12 수요일」. 앞 메시지와 날이 바뀔 때만 그린다 */
export function DayMark(props: { at: string; previousAt: string | undefined }) {
  const { at, previousAt } = props;
  if (previousAt && dayKey(previousAt) === dayKey(at)) return null;
  return (
    <h3 className="mb-2.5 mt-5 text-[13px] font-medium leading-5 tabular-nums text-sz-n-600 first:mt-3.5">
      {formatDayMark(at)}
    </h3>
  );
}
