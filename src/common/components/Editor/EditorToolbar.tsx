import {
  FOCUS_RING,
  PANEL_BTN,
  PANEL_BTN_PRIMARY,
  PANEL_BTN_SM,
} from "@/common/components/Panel/panelStyle";
import { toSafeLink } from "@/common/utils/noticeHtml";
import { cn } from "@/lib/utils";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Strikethrough,
  Table as TableIcon,
  Underline,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

const BLOCK_OPTIONS = [
  { value: 0, label: "본문" },
  { value: 1, label: "제목 1" },
  { value: 2, label: "제목 2" },
  { value: 3, label: "제목 3" },
] as const;

function ToolButton(props: {
  label: string;
  icon: LucideIcon;
  isOn?: boolean;
  isDisabled?: boolean;
  onClick: () => void;
}) {
  const { label, icon: Icon, isOn = false, isDisabled, onClick } = props;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={isOn}
      disabled={isDisabled}
      // 누를 때 본문의 커서를 잃지 않게
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-7 shrink-0 cursor-pointer place-items-center rounded-[4px] disabled:cursor-not-allowed disabled:text-sz-n-300",
        isOn
          ? "bg-sz-accent-50 text-sz-accent-600"
          : "text-sz-n-700 enabled:hover:bg-sz-n-200",
        FOCUS_RING
      )}
    >
      <Icon className="size-4" strokeWidth={1.8} aria-hidden />
    </button>
  );
}

const Divider = () => (
  <span className="mx-[5px] h-[18px] w-px shrink-0 bg-sz-n-300" />
);

/** 시안 09 `.eb` — 도구 한 줄. 커서가 표 안에 있을 때만 아래에 행 · 열 버튼 한 줄이 더 나온다 */
export default function EditorToolbar(props: {
  editor: Editor;
  /** 「사진 0 / 3」 */
  imageText: string;
  isImageDisabled: boolean;
  onImageUpload: () => void;
}) {
  const { editor, imageText, isImageDisabled, onImageUpload } = props;
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const run = () => editor.chain().focus();
  const level =
    ([1, 2, 3] as const).find((value) =>
      editor.isActive("heading", { level: value })
    ) ?? 0;

  return (
    <div className="relative shrink-0">
      <div className="flex min-h-[39px] flex-wrap items-center gap-px border-b border-sz-n-200 bg-sz-n-50 px-1.5">
        <select
          aria-label="글자 크기"
          value={level}
          onChange={(event) => {
            const next = BLOCK_OPTIONS.find(
              (option) => option.value === Number(event.target.value)
            )?.value;
            if (next) run().setHeading({ level: next }).run();
            else run().setParagraph().run();
          }}
          className="mr-1 h-7 cursor-pointer rounded-[6px] border border-sz-n-300 bg-white px-1.5 text-[13px] text-sz-n-900 outline-none focus:border-sz-accent-500"
        >
          {BLOCK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Divider />
        <ToolButton
          label="굵게"
          icon={Bold}
          isOn={editor.isActive("bold")}
          onClick={() => run().toggleBold().run()}
        />
        <ToolButton
          label="기울임"
          icon={Italic}
          isOn={editor.isActive("italic")}
          onClick={() => run().toggleItalic().run()}
        />
        <ToolButton
          label="밑줄"
          icon={Underline}
          isOn={editor.isActive("underline")}
          onClick={() => run().toggleUnderline().run()}
        />
        <ToolButton
          label="취소선"
          icon={Strikethrough}
          isOn={editor.isActive("strike")}
          onClick={() => run().toggleStrike().run()}
        />
        <Divider />
        <ToolButton
          label="점 목록"
          icon={List}
          isOn={editor.isActive("bulletList")}
          onClick={() => run().toggleBulletList().run()}
        />
        <ToolButton
          label="번호 목록"
          icon={ListOrdered}
          isOn={editor.isActive("orderedList")}
          onClick={() => run().toggleOrderedList().run()}
        />
        <Divider />
        <ToolButton
          label="링크"
          icon={LinkIcon}
          isOn={editor.isActive("link")}
          onClick={() => setIsLinkOpen((isOpen) => !isOpen)}
        />
        <ToolButton
          label="사진"
          icon={ImageIcon}
          isDisabled={isImageDisabled}
          onClick={onImageUpload}
        />
        <ToolButton
          label="표"
          icon={TableIcon}
          isOn={editor.isActive("table")}
          isDisabled={editor.isActive("table")}
          onClick={() =>
            run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        />
        <ToolButton
          label="구분선"
          icon={Minus}
          onClick={() => run().setHorizontalRule().run()}
        />
        <span className="ml-auto shrink-0 pr-1.5 text-[12px] tabular-nums text-sz-n-600">
          {imageText}
        </span>
      </div>
      {editor.isActive("table") && (
        <div
          className="flex gap-1.5 border-b border-sz-n-200 px-2 py-1.5"
          onMouseDown={(event) => event.preventDefault()}
        >
          {(
            [
              ["행 추가", () => run().addRowAfter().run()],
              ["열 추가", () => run().addColumnAfter().run()],
              ["행 삭제", () => run().deleteRow().run()],
              ["열 삭제", () => run().deleteColumn().run()],
              ["표 삭제", () => run().deleteTable().run()],
            ] as const
          ).map(([label, onClick]) => (
            <button
              key={label}
              type="button"
              className={PANEL_BTN_SM}
              onClick={onClick}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {isLinkOpen && (
        <LinkBox editor={editor} onClose={() => setIsLinkOpen(false)} />
      )}
    </div>
  );
}

/** 시안 09 `.el` — 주소 입력. 비우고 확인하면 링크를 뺀다 */
function LinkBox(props: { editor: Editor; onClose: () => void }) {
  const { editor, onClose } = props;
  const [url, setUrl] = useState<string>(
    () => editor.getAttributes("link").href ?? ""
  );
  const [isInvalid, setIsInvalid] = useState(false);

  const apply = () => {
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!url.trim()) {
      chain.unsetLink().run();
      onClose();
      return;
    }
    const href = toSafeLink(url);
    if (!href) {
      setIsInvalid(true);
      return;
    }
    // 고른 글이 없으면 주소를 글로 넣는다
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }],
        })
        .run();
    } else {
      chain.setLink({ href }).run();
    }
    onClose();
  };

  return (
    <div className="absolute left-2 top-[42px] z-10 rounded-[8px] border border-sz-n-200 bg-white p-2 shadow-[0_8px_24px_rgba(26,27,31,0.12)]">
      <div className="flex gap-1.5">
        <input
          autoFocus
          aria-label="링크 주소"
          aria-invalid={isInvalid}
          placeholder="https://"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setIsInvalid(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              apply();
            }
            if (event.key === "Escape") onClose();
          }}
          className={cn(
            "h-8 w-[260px] rounded-[6px] border bg-white px-2.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-500 focus:border-sz-accent-500",
            isInvalid ? "border-sz-danger-text" : "border-sz-n-300"
          )}
        />
        <button
          type="button"
          className={cn(PANEL_BTN_PRIMARY, "h-8 px-3")}
          onClick={apply}
        >
          확인
        </button>
        <button
          type="button"
          className={cn(PANEL_BTN, "h-8 px-3")}
          onClick={onClose}
        >
          취소
        </button>
      </div>
      {isInvalid && (
        <p role="alert" className="mt-1.5 text-[11px] text-sz-danger-text">
          웹 주소 · 메일 · 전화번호만 넣을 수 있습니다
        </p>
      )}
    </div>
  );
}
