import {
  FOCUS_RING,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useDraftText } from "@/common/hooks/useDraftText";
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import {
  FileButton,
  PickedFiles,
} from "@/features/thread/components/FilePicker";
import QuickReplies from "@/features/thread/components/QuickReplies";
import type { ReplyTarget } from "@/features/thread/types";
import { useCallback, useEffect, useRef, useState } from "react";

/** 글 쓰는 칸(시안 20a) — 쓰던 글은 채널마다 이 브라우저에 남는다. Ctrl+Enter로도 보낸다 */
export default function Composer(props: {
  threadId: number;
  files: Array<File>;
  onFilesChange: (files: Array<File>) => void;
  reply: ReplyTarget | null;
  onReplyCancel: () => void;
  onSend: (content: string) => void;
}) {
  const { threadId, files, onFilesChange, reply, onReplyCancel, onSend } =
    props;
  const { text, setText, clear } = useDraftText(`channel-${threadId}`);
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim() !== "" || files.length > 0;
  const replyId = reply?.messageId;

  useEffect(() => {
    if (replyId !== undefined) textRef.current?.focus();
  }, [replyId]);

  const closeQuick = useCallback(() => setIsQuickOpen(false), []);

  const handleSend = () => {
    if (!canSend) return;
    onSend(text);
    clear();
  };

  return (
    <div className="relative shrink-0 border-t border-sz-n-200 px-6 py-4">
      {isQuickOpen && (
        <QuickReplies
          text={text}
          onClose={closeQuick}
          onPick={(content) => {
            setText(text.trim() ? `${text.trimEnd()}\n${content}` : content);
            setIsQuickOpen(false);
            textRef.current?.focus();
          }}
        />
      )}
      {reply && (
        <div className="mb-2 flex h-9 items-center justify-between rounded-[6px] bg-sz-accent-50 pl-3 pr-1 text-[13px] text-sz-n-900">
          <span className="truncate">
            <b className="font-semibold">{reply.title}</b>에 답변
          </span>
          <button
            type="button"
            aria-label="답변할 요청 떼기"
            className={`size-7 shrink-0 cursor-pointer rounded-[6px] text-sz-n-600 hover:text-sz-n-900 ${FOCUS_RING}`}
            onClick={onReplyCancel}
          >
            ✕
          </button>
        </div>
      )}
      <textarea
        ref={textRef}
        aria-label="메시지"
        placeholder="상대에게는 「SHOWROOMZ 운영팀」으로 보입니다"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            handleSend();
          }
        }}
        className="block h-[76px] w-full resize-none rounded-[6px] border border-sz-n-300 bg-white px-3 py-[9px] text-[14px] leading-[22px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
      />
      <PickedFiles files={files} onChange={onFilesChange} />
      <div className="mt-2.5 flex items-center gap-2">
        <FileButton files={files} onChange={onFilesChange} />
        <button
          type="button"
          data-quick-toggle
          aria-expanded={isQuickOpen}
          className={`${PANEL_BTN} ${isQuickOpen ? "bg-sz-n-100" : ""}`}
          disabled={!DEV_MOCK_ENABLED}
          title={DEV_MOCK_ENABLED ? undefined : "준비 중"}
          onClick={() => setIsQuickOpen((prev) => !prev)}
        >
          자주 쓰는 답변{!DEV_MOCK_ENABLED && " · 준비 중"}
        </button>
        <button
          type="button"
          className={`${PANEL_BTN_PRIMARY} ml-auto min-w-[92px]`}
          disabled={!canSend}
          onClick={handleSend}
        >
          {reply ? "답변 보내기" : "보내기"}
        </button>
      </div>
    </div>
  );
}
