import { PAPER } from "@/features/contract/components/detail/paperStyle";
import type { AdminContractDetail } from "@/features/contract/types";
import {
  findDocumentMark,
  overDataKeys,
} from "@/features/contract/utils/documentHtml";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

/**
 * 시안 `.pp` — 인쇄용 모양 위에 화면용 모양을 덧씌운다. 정한 값은 진한 글씨 · 기준을 넘으면 노란 바탕 ·
 * 찾아온 자리는 파란 테두리(`PaperParts.Value`와 같다)
 */
const SCREEN_STYLE = `
html, body { overflow: hidden; }
body { font-family: "Pretendard", system-ui, sans-serif; font-size: 12.5px; line-height: 20px; color: var(--n-700); word-break: keep-all; }
h1.doc { margin: 0; font-size: 20px; line-height: 28px; letter-spacing: 6px; color: var(--n-900); }
.doc-sub { margin: 4px 0 18px; font-size: 12px; color: var(--n-600); }
h2.art { margin: 20px 0 6px; padding: 0; border: 0; font-size: 13.5px; font-weight: 600; line-height: 20px; color: var(--n-900); }
p { margin: 0 0 6px; text-align: left; }
ol.cl { padding-left: 20px; }
ol.cl > li { margin-bottom: 4px; }
table, table.prod { margin: 8px 0; font-size: 12px; line-height: 18px; }
th, td { border: 1px solid var(--n-300); padding: 6px 8px; }
th, td.lab { background: var(--n-100); font-weight: 400; line-height: 18px; color: var(--n-700); }
[data-k] { margin: 0 -2px; border-radius: 3px; padding: 1px 2px; font-weight: 600; color: var(--n-900); }
.is-over { background: var(--over); }
.is-active { border-radius: 3px; outline: 2px solid var(--active); outline-offset: 1px; }
li.is-active { outline-offset: -2px; }
`;

/** 계약서 문서 안에서 쓸 색 — 이 화면의 토큰 값을 넘겨준다 */
const TOKENS: Record<string, string> = {
  "--n-100": "--color-sz-n-100",
  "--n-300": "--color-sz-n-300",
  "--n-600": "--color-sz-n-600",
  "--n-700": "--color-sz-n-700",
  "--n-900": "--color-sz-n-900",
  "--over": "--color-sz-warning-bg",
  "--active": "--color-sz-accent-500",
};

function applyScreenStyle(doc: Document) {
  const tokens = getComputedStyle(document.documentElement);
  Object.entries(TOKENS).forEach(([name, token]) => {
    doc.documentElement.style.setProperty(name, tokens.getPropertyValue(token));
  });
  // 서체 파일은 이 화면이 싣는 것을 같이 쓴다
  const font = document.querySelector<HTMLLinkElement>(
    'link[rel="stylesheet"][href*="pretendard"]'
  );
  if (font) doc.head.append(font.cloneNode());
  const style = doc.createElement("style");
  style.textContent = SCREEN_STYLE;
  doc.head.append(style);
}

/** 서버가 준 계약서 글 — 내려받는 계약서와 같은 글이라 모양을 그대로 두고 따로 된 문서로 그린다(스크립트는 돌지 않는다) */
export default function ContractDocument(props: {
  html: string;
  detail: AdminContractDetail;
  activeKey: string | null;
}) {
  const { html, detail, activeKey } = props;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!doc) return;
    // 창 폭이 바뀌면 줄 수가 달라져 높이를 다시 잰다
    const observer = new ResizeObserver(() =>
      setHeight(Math.ceil(doc.body.getBoundingClientRect().height))
    );
    observer.observe(doc.body);
    return () => observer.disconnect();
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const overKeys = new Set(overDataKeys(detail));
    doc.querySelectorAll<HTMLElement>("[data-k]").forEach((mark) => {
      mark.classList.toggle("is-over", overKeys.has(mark.dataset.k ?? ""));
    });
  }, [doc, detail]);

  useEffect(() => {
    if (!doc || !activeKey) return;
    const mark = findDocumentMark(doc, detail, activeKey);
    mark?.classList.add("is-active");
    return () => mark?.classList.remove("is-active");
  }, [doc, detail, activeKey]);

  return (
    <article className={cn(PAPER, "pb-12 pt-10")}>
      <iframe
        ref={frameRef}
        title="계약서 전문"
        sandbox="allow-same-origin"
        srcDoc={html}
        onLoad={() => {
          const loaded = frameRef.current?.contentDocument ?? null;
          if (loaded) applyScreenStyle(loaded);
          setDoc(loaded);
        }}
        className="block w-full border-0"
        style={{ height }}
      />
    </article>
  );
}
