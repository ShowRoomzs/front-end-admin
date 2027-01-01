import {
  ActionDialog,
  DialogLabel,
} from "@/common/components/Dialog/ActionDialog";
import { EDITOR_INPUT_CLASS } from "@/common/components/Panel/EditorParts";
import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import {
  FOCUS_RING_INSET,
  LINK_CLASS,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import {
  QUICK_REPLY_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "@/features/thread/constants/params";
import {
  useDeleteQuickReply,
  useQuickReplies,
  useSaveQuickReply,
} from "@/features/thread/hooks/useQuickReplies";
import { useEffect, useRef, useState } from "react";

type Editing = { id: number | null; name: string; content: string };

/**
 * 자주 쓰는 답변(시안 20a A3) — 입력칸 위에 뜨고, 누르면 쓰던 글 뒤에 붙는다.
 * 모든 운영자가 같은 목록을 쓴다(AJ-53).
 */
export default function QuickReplies(props: {
  /** 쓰고 있던 글 — 추가 창의 내용에 채운다 */
  text: string;
  onPick: (content: string) => void;
  onClose: () => void;
}) {
  const { text, onPick, onClose } = props;
  const { data: replies, isError, refetch } = useQuickReplies();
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
            onClick={() => setEditing({ id: null, name: "", content: text })}
          >
            추가
          </button>
        </div>
        <ul className="min-h-0 overflow-y-auto py-1">
          {!replies && (
            <li className="px-4 py-6 text-center text-[13px] text-sz-n-600">
              {isError ? (
                <button
                  type="button"
                  className={LINK_CLASS}
                  onClick={() => void refetch()}
                >
                  불러오지 못했습니다. 다시 시도
                </button>
              ) : (
                "불러오는 중"
              )}
            </li>
          )}
          {replies?.length === 0 && (
            <li className="px-4 py-6 text-center text-[13px] text-sz-n-600">
              저장한 답변이 없습니다
            </li>
          )}
          {replies?.map((item) => (
            <li
              key={item.quickReplyId}
              className="flex items-center hover:bg-sz-n-50 focus-within:bg-sz-n-50"
            >
              <button
                type="button"
                className={`min-w-0 flex-1 cursor-pointer py-2 pl-4 text-left ${FOCUS_RING_INSET}`}
                onClick={() => onPick(item.content)}
              >
                <span className="block truncate text-[14px] font-semibold leading-[22px] text-sz-n-900">
                  {item.name}
                </span>
                <span className="block truncate text-[13px] leading-[21px] text-sz-n-700">
                  {item.content}
                </span>
              </button>
              <button
                type="button"
                aria-label={`${item.name} 수정`}
                className={`shrink-0 cursor-pointer px-4 py-2 text-[12px] text-sz-n-600 hover:text-sz-n-900 ${FOCUS_RING_INSET}`}
                onClick={() =>
                  setEditing({
                    id: item.quickReplyId,
                    name: item.name,
                    content: item.content,
                  })
                }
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
  const { id } = initial;
  const [name, setName] = useState(initial.name);
  const [content, setContent] = useState(
    initial.content.slice(0, QUICK_REPLY_MAX_LENGTH)
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const save = useSaveQuickReply();
  const remove = useDeleteQuickReply();

  const finish = (message: string) => ({
    onSuccess: () => {
      toast.success(message);
      onClose();
    },
  });

  if (isDeleting && id !== null) {
    return (
      <ActionDialog
        title="자주 쓰는 답변 삭제"
        confirmLabel="삭제"
        isDanger
        isSubmitting={remove.isPending}
        onClose={() => setIsDeleting(false)}
        onConfirm={() =>
          remove.mutate(id, finish("자주 쓰는 답변을 삭제했습니다."))
        }
      >
        「{initial.name}」을(를) 모든 운영자의 목록에서 삭제합니다.
      </ActionDialog>
    );
  }

  return (
    <ModalShell
      isOpen
      title={id === null ? "자주 쓰는 답변 추가" : "자주 쓰는 답변 수정"}
      onClose={onClose}
      footer={
        <>
          {id !== null && (
            <button
              type="button"
              className={`${PANEL_BTN} mr-auto`}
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
            disabled={!name.trim() || !content.trim() || save.isPending}
            onClick={() =>
              save.mutate(
                { id, name: name.trim(), content: content.trim() },
                finish(
                  id === null
                    ? "자주 쓰는 답변을 추가했습니다."
                    : "자주 쓰는 답변을 저장했습니다."
                )
              )
            }
          >
            {id === null ? "추가" : "저장"}
          </button>
        </>
      }
    >
      <div className="[&>label:first-child]:mt-0">
        <DialogLabel htmlFor="quick-title" required>
          이름
        </DialogLabel>
        <input
          id="quick-title"
          value={name}
          maxLength={TITLE_MAX_LENGTH}
          onChange={(event) => setName(event.target.value)}
          className={`${EDITOR_INPUT_CLASS} w-full px-3`}
        />
        <DialogLabel htmlFor="quick-content" required>
          내용
        </DialogLabel>
        <textarea
          id="quick-content"
          value={content}
          maxLength={QUICK_REPLY_MAX_LENGTH}
          onChange={(event) => setContent(event.target.value)}
          className="block h-[152px] w-full resize-none break-keep rounded-[6px] border border-sz-n-300 bg-white px-3 py-2.5 text-[14px] leading-[22px] text-sz-n-900 outline-none focus:border-sz-accent-500"
        />
      </div>
    </ModalShell>
  );
}
