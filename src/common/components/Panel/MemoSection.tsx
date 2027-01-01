import { PanelSection } from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  PANEL_BTN_SM,
  PANEL_BTN_SM_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import { useUnsavedText } from "@/common/hooks/useUnsavedText";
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
  /** 비우면 「메모 쓰기」가 없다(탈퇴 회원 · 아직 서버가 받지 않는 화면) */
  onCreate?: (content: string) => Promise<unknown>;
  /** 메모가 없어도 「운영자 메모 0」으로 적는다(거래 화면) */
  showsZero?: boolean;
}

/**
 * 운영자 메모 — 쓸 때마다 쌓이고 최신이 맨 위. 저장한 메모는 고치거나 지울 수 없다(DS 14장).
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
    showsZero = false,
  } = props;
  const [draft, setDraft] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useUnsavedText(!!draft?.trim());

  const handleSave = async () => {
    if (!draft || !onCreate) return;
    setIsSaving(true);
    try {
      await onCreate(draft.trim());
      setDraft(null);
    } catch {
      // 공용 알림이 이유를 띄운다
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PanelSection
      title={total > 0 || showsZero ? `운영자 메모 ${total}` : "운영자 메모"}
      action={
        onCreate &&
        draft === null && (
          <button
            type="button"
            className={`${LINK_CLASS} text-[12px]`}
            onClick={() => setDraft("")}
          >
            메모 쓰기
          </button>
        )
      }
    >
      {draft !== null && (
        <div className="mb-2.5 mt-1">
          <textarea
            autoFocus
            aria-label="운영자 메모"
            maxLength={MAX_LENGTH}
            placeholder={placeholder}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="block h-[68px] w-full resize-none rounded-[6px] border border-sz-n-300 px-2.5 py-2 text-[13px] leading-5 text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500"
          />
          <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-sz-n-600">
            <span className="shrink-0 tabular-nums">
              {draft.length} / {MAX_LENGTH}
            </span>
            <span className="ml-1 mr-auto break-keep">
              저장하면 고치거나 지울 수 없습니다
            </span>
            <button
              type="button"
              className={PANEL_BTN_SM}
              onClick={() => setDraft(null)}
            >
              취소
            </button>
            <button
              type="button"
              className={PANEL_BTN_SM_PRIMARY}
              disabled={draft.trim() === "" || isSaving}
              onClick={handleSave}
            >
              저장
            </button>
          </div>
        </div>
      )}

      {(isOpen ? memos : memos.slice(0, COLLAPSED_COUNT)).map((memo) => (
        <div key={memo.memoId} className="mb-2 leading-5">
          <p className="whitespace-pre-line break-keep text-[13px] text-sz-n-700 [overflow-wrap:anywhere]">
            {memo.content}
          </p>
          <p className="text-[12px] tabular-nums text-sz-n-600">
            {formatEventTime(memo.createdAt)} · {memo.authorName}
          </p>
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
