import {
  ActionDialog,
  DialogLabel,
  DialogTextarea,
} from "@/common/components/Dialog/ActionDialog";
import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  FOCUS_RING_INSET,
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_DANGER,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import {
  QUICK_REPLY_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "@/features/thread/constants/params";
import {
  useMockAction,
  useQuickReplies,
} from "@/features/thread/hooks/useChannelExtras";
import {
  channelMock,
  type QuickReply,
} from "@/features/thread/services/channelMock";
import { useEffect, useRef, useState } from "react";

type Editing = { id: number | null; title: string; content: string };

/**
 * 자주 쓰는 답변(시안 20a A3) — 입력칸 위에 뜨고, 누르면 쓰던 글 뒤에 붙는다.
 * 서버 대기(AJ-53)라 개발 서버에서만 열린다.
 */
export default function QuickReplies(props: {
  /** 쓰고 있던 글 — 추가 창의 내용에 채운다 */
  text: string;
  onPick: (content: string) => void;
  onClose: () => void;
}) {
  const { text, onPick, onClose } = props;
  const replies = useQuickReplies();
  const [editing, setEditing] = useState<Editing | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const isEditing = editing !== null;

  useEffect(() => {
    if (isEditing) return;
    ref.current?.querySelector("button")?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const handleDown = (event: PointerEvent) => {
      const target = event.target as Element;
      // 여는 버튼은 스스로 닫는다
      if (target.closest("[data-quick-toggle]")) return;
      if (!ref.current?.contains(target)) onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handleDown);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handleDown);
    };
  }, [isEditing, onClose]);

  return (
    <>
      <div
        ref={ref}
        role="dialog"
        aria-label="자주 쓰는 답변"
        className="absolute inset-x-6 bottom-[calc(100%-8px)] z-10 flex max-h-[420px] flex-col overflow-hidden rounded-[8px] border border-sz-n-200 bg-white shadow-[0_8px_24px_rgba(17,19,24,0.14)]"
      >
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-sz-n-200 px-4 text-[13px]">
          <b className="font-semibold text-sz-n-900">자주 쓰는 답변</b>
          <button
            type="button"
            className={LINK_CLASS}
            onClick={() => setEditing({ id: null, title: "", content: text })}
          >
            추가
          </button>
        </div>
        <ul className="min-h-0 overflow-y-auto py-1">
          {replies?.length === 0 && (
            <li className="px-4 py-6 text-center text-[13px] text-sz-n-600">
              저장한 답변이 없습니다
            </li>
          )}
          {replies?.map((item) => (
            <li
              key={item.id}
              className="flex items-center hover:bg-sz-n-50 focus-within:bg-sz-n-50"
            >
              <button
                type="button"
                className={`min-w-0 flex-1 cursor-pointer py-2 pl-4 text-left ${FOCUS_RING_INSET}`}
                onClick={() => onPick(item.content)}
              >
                <span className="block truncate text-[14px] font-semibold leading-[22px] text-sz-n-900">
                  {item.title}
                </span>
                <span className="block truncate text-[13px] leading-[21px] text-sz-n-700">
                  {item.content}
                </span>
              </button>
              <button
                type="button"
                aria-label={`${item.title} 수정`}
                className={`shrink-0 cursor-pointer px-4 py-2 text-[12px] text-sz-n-600 hover:text-sz-n-900 ${FOCUS_RING_INSET}`}
                onClick={() => setEditing(item)}
              >
                수정
              </button>
            </li>
          ))}
        </ul>
      </div>
      {editing && (
        <QuickReplyDialog initial={editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function QuickReplyDialog(props: { initial: Editing; onClose: () => void }) {
  const { initial, onClose } = props;
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(
    initial.content.slice(0, QUICK_REPLY_MAX_LENGTH)
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const { mutate, isPending } = useMockAction<void>();
  const isNew = initial.id === null;

  const run = (action: () => Promise<void>, message: string) =>
    mutate(action, {
      onSuccess: () => {
        toast.success(message);
        onClose();
      },
    });

  if (isDeleting) {
    return (
      <ActionDialog
        title="자주 쓰는 답변 삭제"
        confirmLabel="삭제"
        isDanger
        isSubmitting={isPending}
        onClose={() => setIsDeleting(false)}
        onConfirm={() =>
          run(
            () => channelMock.deleteQuickReply((initial as QuickReply).id),
            "자주 쓰는 답변을 삭제했습니다."
          )
        }
      >
        「{initial.title}」을(를) 모든 운영자의 목록에서 삭제합니다.
      </ActionDialog>
    );
  }

  return (
    <ModalShell
      isOpen
      title={isNew ? "자주 쓰는 답변 추가" : "자주 쓰는 답변 수정"}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button
              type="button"
              className={`${PANEL_BTN_DANGER} mr-auto`}
              onClick={() => setIsDeleting(true)}
            >
              삭제
            </button>
          )}
          <button type="button" className={PANEL_BTN} onClick={onClose}>
            닫기
          </button>
          <button
            type="button"
            className={PANEL_BTN_PRIMARY}
            disabled={!title.trim() || !content.trim() || isPending}
            onClick={() =>
              run(
                () =>
                  channelMock.saveQuickReply({
                    id: initial.id,
                    title: title.trim(),
                    content: content.trim(),
                  }),
                isNew
                  ? "자주 쓰는 답변을 추가했습니다."
                  : "자주 쓰는 답변을 저장했습니다."
              )
            }
          >
            {isNew ? "추가" : "저장"}
          </button>
        </>
      }
    >
      <div className="[&>label:first-child]:mt-0">
        <DialogLabel
          htmlFor="quick-title"
          required
          counter={`${title.length} / ${TITLE_MAX_LENGTH}`}
        >
          이름
        </DialogLabel>
        <input
          id="quick-title"
          value={title}
          maxLength={TITLE_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          className="h-8 w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 outline-none focus:border-sz-accent-500"
        />
        <DialogLabel
          htmlFor="quick-content"
          required
          counter={`${content.length.toLocaleString()} / ${QUICK_REPLY_MAX_LENGTH.toLocaleString()}`}
        >
          내용
        </DialogLabel>
        <DialogTextarea
          id="quick-content"
          value={content}
          maxLength={QUICK_REPLY_MAX_LENGTH}
          onChange={setContent}
        />
      </div>
    </ModalShell>
  );
}
