import { PanelSection } from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  PANEL_BTN_SM,
  PANEL_BTN_SM_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { formatEventTime } from "@/common/utils/dueText";
import { useState } from "react";

const MAX_LENGTH = 300;
const COLLAPSED_COUNT = 2;

/** 서버 메모 모양(`MemberMemo` · `ConsumerMemo`)과 맞는다 */
export interface PanelMemo {
  memoId: number;
  authorName: string;
  content: string;
  createdAt: string;
  modifiedAt: string | null;
  /** 내가 쓴 메모 · 24시간 이내 — 서버 값을 그대로 쓴다 */
  editable: boolean;
}

interface MemoSectionProps {
  /** 최신순 */
  memos: Array<PanelMemo>;
  /** 전체 개수 — 상세 응답이 최신 몇 건만 줄 때 넘긴다 */
  total?: number;
  /** 「이전 메모 N개 보기」를 눌렀을 때 — 받아 둔 것이 모자라면 여기서 전체를 불러온다 */
  onExpand?: () => void;
  /** 「통화 내용이나 판단 근거를 적습니다. 브랜드에게는 보이지 않습니다.」 */
  placeholder: string;
  /** 탈퇴 회원 — 비우면 「메모 쓰기」가 없다 */
  onCreate?: (content: string) => Promise<unknown>;
  /** 상세 화면에서만 넘긴다(목록 요약에서는 쓰기만) */
  onUpdate?: (memoId: number, content: string) => Promise<unknown>;
  onDelete?: (memoId: number) => Promise<unknown>;
}

/**
 * 관리자 메모 — 쓸 때마다 쌓이고 최신이 맨 위. 창을 띄우지 않는다.
 * [수정]하면 그 메모가 입력칸으로 올라가고, [삭제]는 그 줄에서 한 번 더 묻는다.
 * 저장에 실패하면 이유는 공용 알림이 띄우고 적던 글은 그대로 둔다.
 * 고른 줄이 바뀌면 입력칸이 닫히게 `key={ID}`를 준다.
 */
export function MemoSection(props: MemoSectionProps) {
  const {
    memos,
    total = memos.length,
    onExpand,
    placeholder,
    onCreate,
    onUpdate,
    onDelete,
  } = props;
  const [draft, setDraft] = useState<{ memoId: number | null; text: string }>();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const run = async (action: () => Promise<unknown>, done: () => void) => {
    setIsSaving(true);
    try {
      await action();
      done();
    } catch {
      // 공용 알림이 이유를 띄운다
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = () => {
    if (!draft) return;
    const { memoId } = draft;
    const text = draft.text.trim();
    run(
      () =>
        memoId === null
          ? (onCreate?.(text) ?? Promise.resolve())
          : (onUpdate?.(memoId, text) ?? Promise.resolve()),
      () => setDraft(undefined)
    );
  };

  const shown = (isOpen ? memos : memos.slice(0, COLLAPSED_COUNT)).filter(
    (memo) => memo.memoId !== draft?.memoId
  );
  const linkClass = `${LINK_CLASS} ml-2 text-[12px]`;

  return (
    <PanelSection
      title={total > 0 ? `관리자 메모 ${total}` : "관리자 메모"}
      action={
        onCreate && (
          <button
            type="button"
            className={`${LINK_CLASS} text-[12px]`}
            onClick={() =>
              setDraft((prev) => prev ?? { memoId: null, text: "" })
            }
          >
            메모 쓰기
          </button>
        )
      }
    >
      {draft && (
        <div className="mb-2.5 mt-1">
          <textarea
            // [수정]으로 다른 메모를 올리면 새 칸으로 보고 다시 초점을 준다
            key={draft.memoId ?? "new"}
            autoFocus
            aria-label="관리자 메모"
            maxLength={MAX_LENGTH}
            placeholder={placeholder}
            value={draft.text}
            onChange={(event) =>
              setDraft({ memoId: draft.memoId, text: event.target.value })
            }
            className="h-[68px] w-full resize-none rounded-[6px] border border-sz-n-300 px-2.5 py-2 text-[13px] leading-5 text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
          />
          <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-sz-n-600">
            <span className="mr-auto tabular-nums">
              {draft.text.length} / {MAX_LENGTH}
            </span>
            <button
              type="button"
              className={PANEL_BTN_SM}
              onClick={() => setDraft(undefined)}
            >
              취소
            </button>
            <button
              type="button"
              className={PANEL_BTN_SM_PRIMARY}
              disabled={draft.text.trim() === "" || isSaving}
              onClick={handleSave}
            >
              저장
            </button>
          </div>
        </div>
      )}

      {shown.map((memo) => (
        <div key={memo.memoId} className="mb-2 leading-5">
          <p className="whitespace-pre-line break-keep text-[13px] text-sz-n-700 [overflow-wrap:anywhere]">
            {memo.content}
          </p>
          {deletingId === memo.memoId ? (
            <p className="text-[12px] text-sz-n-600">
              지우면 되돌릴 수 없습니다
              <button
                type="button"
                className={linkClass}
                disabled={isSaving}
                onClick={() =>
                  run(
                    () => onDelete?.(memo.memoId) ?? Promise.resolve(),
                    () => setDeletingId(null)
                  )
                }
              >
                지우기
              </button>
              <button
                type="button"
                autoFocus
                className={linkClass}
                onClick={() => setDeletingId(null)}
              >
                취소
              </button>
            </p>
          ) : (
            <p className="text-[12px] tabular-nums text-sz-n-600">
              {formatEventTime(memo.createdAt)}
              {memo.modifiedAt && " 수정됨"} · {memo.authorName}
              {memo.editable && onUpdate && (
                <button
                  type="button"
                  className={linkClass}
                  onClick={() =>
                    setDraft({ memoId: memo.memoId, text: memo.content })
                  }
                >
                  수정
                </button>
              )}
              {memo.editable && onDelete && (
                <button
                  type="button"
                  className={linkClass}
                  onClick={() => setDeletingId(memo.memoId)}
                >
                  삭제
                </button>
              )}
            </p>
          )}
        </div>
      ))}

      {total > COLLAPSED_COUNT && (
        <button
          type="button"
          className={`${LINK_CLASS} mb-1 text-[12px]`}
          onClick={() => {
            if (!isOpen) onExpand?.();
            setIsOpen(!isOpen);
          }}
        >
          {isOpen ? "접기" : `이전 메모 ${total - COLLAPSED_COUNT}개 보기`}
        </button>
      )}
    </PanelSection>
  );
}
