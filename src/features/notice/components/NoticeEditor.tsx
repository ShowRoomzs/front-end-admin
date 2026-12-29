import { DialogLabel } from "@/common/components/Dialog/ActionDialog";
import Editor from "@/common/components/Editor/Editor";
import {
  EDITOR_INPUT_CLASS,
  EditorBody,
  EditorTitle,
} from "@/common/components/Panel/EditorParts";
import { PanelActions } from "@/common/components/Panel/PanelSide";
import {
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
} from "@/common/components/Panel/panelStyle";
import toast from "@/common/lib/toast";
import { getApiError } from "@/common/utils/apiError";
import { formatDateTimeShort } from "@/common/utils/formatDate";
import { isEmptyHtml } from "@/common/utils/noticeHtml";
import {
  NOTICE_IMAGE_UPLOAD_TYPE,
  TITLE_MAX_LENGTH,
} from "@/features/notice/constants/params";
import {
  useSaveNotice,
  useToggleNotice,
} from "@/features/notice/hooks/useNoticeQueries";
import type { NoticeDetail } from "@/features/notice/types/notice";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

function getHistory(notice: NoticeDetail) {
  const created = formatDateTimeShort(notice.createdAt);
  const modified = formatDateTimeShort(notice.modifiedAt);
  return [
    `${created} 등록`,
    modified !== created && `${modified} 수정`,
    notice.endedAt && `${formatDateTimeShort(notice.endedAt)} 게시 종료`,
    notice.authorName,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 시안 09 오른쪽 — 고치기 · 등록. 다른 공지를 열거나 되돌릴 때는 `key`로 새로 그린다 */
export default function NoticeEditor(props: {
  /** 없으면 등록 */
  notice: NoticeDetail | null;
  onDirtyChange: (isDirty: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { notice, onDirtyChange, onCancel, onSaved } = props;
  // 고치는 동안 목록을 다시 받아도 쓰던 글이 바뀌지 않게 처음 값을 잡아 둔다
  const [initial] = useState({
    title: notice?.title ?? "",
    pinned: notice?.pinned ?? false,
  });
  const [title, setTitle] = useState(initial.title);
  const [pinned, setPinned] = useState(initial.pinned);
  const [savedHtml, setSavedHtml] = useState("");
  const [html, setHtml] = useState("");
  const { mutate: save, isPending: isSaving } = useSaveNotice();
  const { mutate: toggle, isPending: isToggling } = useToggleNotice();

  const isDirty =
    title !== initial.title || pinned !== initial.pinned || html !== savedHtml;
  const isValid =
    title.trim() !== "" &&
    title.length <= TITLE_MAX_LENGTH &&
    !isEmptyHtml(html);
  const isPublished = notice?.status === "PUBLISHED";

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const handleSave = () =>
    save(
      {
        noticeId: notice?.noticeId ?? null,
        body: { title: title.trim(), content: html, pinned },
      },
      {
        onSuccess: () => {
          toast.success(notice ? "저장했습니다." : "공지를 등록했습니다.");
          onSaved();
        },
        onError: (error) =>
          toast.error(
            notice ? "저장하지 못했습니다." : "등록하지 못했습니다.",
            {
              description:
                getApiError(error).message ?? "쓴 글은 그대로 있습니다.",
            }
          ),
      }
    );

  const handleToggle = (noticeId: number) =>
    toggle(
      { noticeId, isEnding: isPublished },
      {
        onSuccess: () =>
          toast.success(
            isPublished ? "게시를 종료했습니다." : "다시 게시했습니다."
          ),
        onError: (error) => {
          if (getApiError(error).code === "INVALID_INPUT_VALUE") {
            toast.info("다른 운영자가 먼저 처리했습니다.");
            return;
          }
          toast.error(
            isPublished
              ? "게시를 종료하지 못했습니다."
              : "다시 게시하지 못했습니다.",
            { description: getApiError(error).message }
          );
        },
      }
    );

  return (
    <>
      <EditorBody>
        <EditorTitle
          title={notice ? "공지 수정" : "공지 등록"}
          status={
            notice && (
              <b
                className={cn(
                  "text-[14px] font-semibold",
                  isPublished ? "text-sz-accent-600" : "text-sz-n-600"
                )}
              >
                {isPublished ? "게시 중" : "게시 종료"}
              </b>
            )
          }
          note={notice && getHistory(notice)}
        />
        <DialogLabel
          htmlFor="notice-title"
          required
          counter={`${title.length} / ${TITLE_MAX_LENGTH}`}
        >
          제목
        </DialogLabel>
        <input
          id="notice-title"
          autoFocus={!notice}
          value={title}
          maxLength={TITLE_MAX_LENGTH}
          className={`${EDITOR_INPUT_CLASS} w-full px-3`}
          onChange={(event) => setTitle(event.target.value)}
        />
        <p className="mb-1 mt-4 text-[12px] font-medium leading-5 text-sz-n-600">
          본문<span className="ml-0.5 text-sz-danger-text">*</span>
        </p>
        <div className="min-h-[300px] flex-1 basis-0">
          <Editor
            initialHtml={notice?.content ?? ""}
            imageUploadType={NOTICE_IMAGE_UPLOAD_TYPE}
            ariaLabel="본문"
            onReady={(ready) => {
              setSavedHtml(ready);
              setHtml(ready);
            }}
            onChange={setHtml}
          />
        </div>
        <label className="my-3.5 mb-4 flex w-fit cursor-pointer items-center gap-2 text-[14px] text-sz-n-900">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(event) => setPinned(event.target.checked)}
            className="size-4 cursor-pointer accent-sz-accent-500"
          />
          중요 공지로 맨 위에 두기
        </label>
      </EditorBody>
      <PanelActions
        left={
          notice && (
            <button
              type="button"
              className={PANEL_BTN}
              disabled={isDirty || isToggling}
              onClick={() => handleToggle(notice.noticeId)}
            >
              {isPublished ? "게시 종료" : "다시 게시"}
            </button>
          )
        }
      >
        {(isDirty || !notice) && (
          <button type="button" className={PANEL_BTN} onClick={onCancel}>
            취소
          </button>
        )}
        <button
          type="button"
          className={PANEL_BTN_PRIMARY}
          disabled={!isDirty || !isValid || isSaving}
          onClick={handleSave}
        >
          {notice ? "저장" : "등록"}
        </button>
      </PanelActions>
    </>
  );
}
