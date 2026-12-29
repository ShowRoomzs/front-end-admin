import createDOMPurify from "dompurify";

/*
  공지 본문 HTML(AJ-35 · AJ-37) — 소비자 앱이 그릴 수 있는 것만 남긴다.
  앱(`termsHtml.ts`의 `parseTermsHtml(html, { rich: true })`)과 같은 규칙이다:
  문단 · 제목 1~3 · 굵게 · 기울임 · 밑줄 · 취소선 · 목록 · 링크 · 사진 · 표 · 구분선만,
  사진은 https, 링크는 http(s) · mailto · tel만. 여기서 바꾸면 앱도 함께 바꿔야 한다.
*/

const ALLOWED_TAGS = [
  "p",
  "br",
  "hr",
  "h1",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];
const ALLOWED_ATTR = ["href", "src", "alt", "colspan", "rowspan", "start"];

const purifier = createDOMPurify(window);

/** 앱에서 열리는 주소만. 「www.example.com」처럼 앞이 빠진 주소는 https로 본다 */
export function toSafeLink(raw: string): string | null {
  const url = Array.from(raw)
    .filter((char) => char > " " && char !== "\u007f")
    .join("");
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]|$)/i.test(url)
    ? `https://${url}`
    : null;
}

const isBlank = (element: Element) =>
  element.tagName === "P" &&
  element.textContent?.trim() === "" &&
  !element.querySelector("img");

/** 편집기에 넣을 때만 남기는 묶음 태그 — 편집기가 줄을 나눈 뒤 문단으로 바꾼다 */
const BLOCK_TAGS = ["div", "blockquote", "h4", "h5", "h6", "pre"];

function clean(html: string, extraTags: Array<string>): HTMLElement {
  const root = document.createElement("div");
  root.append(
    purifier.sanitize(html, {
      ALLOWED_TAGS: [...ALLOWED_TAGS, ...extraTags],
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
      RETURN_DOM_FRAGMENT: true,
    })
  );
  root.querySelectorAll("a").forEach((link) => {
    const href = toSafeLink(link.getAttribute("href") ?? "");
    if (href) link.setAttribute("href", href);
    else link.replaceWith(...link.childNodes);
  });
  root.querySelectorAll("img").forEach((image) => {
    if (!/^https:\/\//i.test(image.getAttribute("src") ?? "")) image.remove();
  });
  return root;
}

/** 저장하는 HTML — 허용한 것만 남기고 끝의 빈 문단을 지운다 */
export function sanitizeNoticeHtml(html: string): string {
  const root = clean(html, []);
  while (root.lastElementChild && isBlank(root.lastElementChild)) {
    root.lastElementChild.remove();
  }
  return root.innerHTML;
}

/** 붙여 넣은 HTML — 사진은 남의 서버 주소라 버린다 */
export function toPastedHtml(html: string): string {
  const root = clean(html, BLOCK_TAGS);
  root.querySelectorAll("img").forEach((image) => image.remove());
  return root.innerHTML;
}

/** 저장된 본문을 편집기에 넣을 HTML로 — 태그 없는 옛 공지는 줄마다 문단으로 바꾼다 */
export function toEditorHtml(content: string): string {
  if (/<[a-z][^>]*>/i.test(content))
    return clean(content, BLOCK_TAGS).innerHTML;
  const root = document.createElement("div");
  content
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((line) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      root.append(paragraph);
    });
  return root.innerHTML;
}

export function countImages(html: string): number {
  return html.match(/<img\b/gi)?.length ?? 0;
}

/** 글도 사진도 없는 본문 */
export function isEmptyHtml(html: string): boolean {
  const root = new DOMParser().parseFromString(html, "text/html").body;
  return root.textContent?.trim() === "" && !root.querySelector("img");
}
