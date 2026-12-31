import { ModalShell } from "@/common/components/ModalShell/ModalShell";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { sanitizeRichHtml } from "@/common/utils/sanitizeRichHtml";
import { useEffect, useMemo, useRef, useState } from "react";

const CLAMP_HEIGHT = 240;

const RICH_CLASS =
  "break-keep text-sz-n-900 [overflow-wrap:anywhere] [&_a]:text-sz-accent-600 [&_a]:underline [&_a]:underline-offset-[3px] [&_h1]:mb-1.5 [&_h1]:font-semibold [&_h2]:mb-1.5 [&_h2]:font-semibold [&_h3]:mb-1.5 [&_h3]:font-semibold [&_img]:max-w-full [&>img:has(+:not(img))]:mb-2.5 [&_li]:ml-4 [&_ol]:mb-2.5 [&_ol]:list-decimal [&_p]:mb-2.5 [&_p[data-photo]:has(+p[data-photo])]:mb-0 [&_table]:max-w-full [&_td]:border [&_td]:border-sz-n-200 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-sz-n-200 [&_th]:px-2 [&_th]:py-1 [&_ul]:mb-2.5 [&_ul]:list-disc";

/** 사진만 든 문단에 표시를 단다 — 그런 문단이 이어지면 사진 사이를 띄우지 않는다(AJ-71) */
function markPhotoParagraphs(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  body.querySelectorAll("p").forEach((paragraph) => {
    if (paragraph.querySelector("img") && !paragraph.textContent?.trim()) {
      paragraph.setAttribute("data-photo", "");
    }
  });
  return body.innerHTML;
}

/** 브랜드가 쓴 HTML — 허용한 태그만 남긴 뒤 그린다(AF-57) */
function RichHtml(props: { html: string; className: string }) {
  return (
    <div
      className={`${RICH_CLASS} ${props.className}`}
      dangerouslySetInnerHTML={{ __html: props.html }}
    />
  );
}

/** 상품 설명 — 240px까지만 보이고 넘치면 [모두 보기]로 전체를 연다. 짧으면 버튼이 없다 */
export default function ProductDescription(props: {
  description: string | null;
}) {
  const { description } = props;
  const html = useMemo(
    () => markPhotoParagraphs(sanitizeRichHtml(description ?? "")),
    [description]
  );
  const imageCount = useMemo(() => html.match(/<img\b/gi)?.length ?? 0, [html]);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isClamped, setIsClamped] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // 이미지는 늦게 떠서 높이가 바뀐다 — 바뀔 때마다 다시 잰다
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() =>
      setIsClamped(content.offsetHeight > CLAMP_HEIGHT)
    );
    observer.observe(content);
    return () => observer.disconnect();
  }, [html]);

  if (!html) {
    return (
      <p className="text-[13px] leading-5 text-sz-n-600">
        등록된 설명이 없습니다
      </p>
    );
  }

  return (
    <>
      <div
        className={`max-h-[240px] overflow-hidden ${isClamped ? "border-b border-sz-n-200" : ""}`}
      >
        <div ref={contentRef} className="flow-root">
          <RichHtml html={html} className="text-[13px] leading-5" />
        </div>
      </div>
      {isClamped && (
        <button
          type="button"
          className={`${LINK_CLASS} pt-2 text-[13px]`}
          onClick={() => setIsOpen(true)}
        >
          모두 보기{imageCount > 0 && ` · 이미지 ${imageCount}장`}
        </button>
      )}
      {isOpen && (
        <ModalShell
          isOpen
          title="상품 설명"
          width={640}
          onClose={() => setIsOpen(false)}
          bodyClassName="h-[720px] max-h-[80vh] overflow-y-auto px-20 py-6"
        >
          <RichHtml html={html} className="text-[14px] leading-[22px]" />
        </ModalShell>
      )}
    </>
  );
}
