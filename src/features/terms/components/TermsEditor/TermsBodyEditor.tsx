import {
  TERMS_BODY_CLASS,
  TERMS_SCROLL_CLASS,
} from "@/features/terms/components/TermsBody/TermsBody";
import type { TermsType } from "@/features/terms/types/terms";
import {
  indentTermsItems,
  normalizeTermsHtml,
  pastedToTermsHtml,
} from "@/features/terms/utils/termsHtml";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent } from "react";

const readClipboard = (event: ClipboardEvent) => ({
  html: event.clipboardData.getData("text/html"),
  text: event.clipboardData.getData("text/plain"),
});

/** 시안 `.tpe` — 본문을 붙여 넣는 칸 */
export function TermsPasteBox(props: {
  type: TermsType;
  onPaste: (html: string) => void;
}) {
  const { type, onPaste } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  // 열리면 바로 붙여 넣을 수 있게 한다
  useEffect(() => boxRef.current?.focus(), []);

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      role="textbox"
      aria-label="본문 붙여 넣기"
      onPaste={(event) => {
        event.preventDefault();
        const html = pastedToTermsHtml(readClipboard(event), type);
        if (html) onPaste(html);
      }}
      className="flex flex-1 cursor-text flex-col items-center justify-center px-6 text-center text-[15px] text-sz-n-600 outline-none focus:bg-sz-n-50 focus:text-sz-n-900"
    >
      여기를 누르고 본문을 붙여 넣으세요 (Ctrl + V)
      <span className="mt-1.5 text-[13px]">
        워드, HTML 코드, 일반 글 모두 됩니다
      </span>
    </div>
  );
}

/**
 * 붙여 넣은 본문을 그 자리에서 고친다. 바뀔 때마다 저장할 모양으로 정리해 `onChange`로 올린다.
 * 커서가 튀지 않게 처음 한 번만 그린다 — 바깥에서 본문을 바꾸면 `key`로 새로 그린다.
 */
export function TermsBodyEditor(props: {
  html: string;
  type: TermsType;
  onChange: (html: string) => void;
}) {
  const { type, onChange } = props;
  // 객체가 바뀌면 React가 innerHTML을 다시 쓴다 — 처음 만든 것을 그대로 준다
  const [initialContent] = useState({
    __html: indentTermsItems(props.html),
  });

  const handlePaste = (event: ClipboardEvent) => {
    event.preventDefault();
    const html = pastedToTermsHtml(readClipboard(event), type);
    if (!html) return;
    // 문장 하나면 지금 문단 안에 글자로, 표나 여러 문단이면 모양 그대로 넣는다
    const single = html.match(/^<(p|h[1-4])>([^<]*)<\/\1>$/);
    if (single) {
      document.execCommand(
        "insertText",
        false,
        readClipboard(event).text.trim()
      );
    } else {
      document.execCommand("insertHTML", false, html);
    }
  };

  return (
    <div
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-multiline="true"
      aria-label="본문"
      onFocus={() =>
        document.execCommand("defaultParagraphSeparator", false, "p")
      }
      onInput={(event) =>
        onChange(normalizeTermsHtml(event.currentTarget.innerHTML))
      }
      onPaste={handlePaste}
      // 끌어다 놓은 그림 · 파일은 본문에 남지 않는다
      onDrop={(event) => event.preventDefault()}
      className={cn(TERMS_SCROLL_CLASS, TERMS_BODY_CLASS)}
      dangerouslySetInnerHTML={initialContent}
    />
  );
}
