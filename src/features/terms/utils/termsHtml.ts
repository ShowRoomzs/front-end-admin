import type {
  TermsContentFormat,
  TermsType,
} from "@/features/terms/types/terms";
import DOMPurify from "dompurify";

/*
  약관 본문 HTML — 붙여 넣은 글을 서버가 저장하는 모양으로 바꾼다.

  서버(`TermsContentSanitizer`)는 아래 태그만 남기고 **속성은 전부** 지운다. 그대로 보내면 합친 칸
  (colspan · rowspan)이 풀려 표의 열이 어긋나고 번호 목록(ol)의 번호가 사라진다. 그래서 여기서 먼저
  합친 칸을 빈 칸으로 채우고 번호를 글자로 적어, 서버가 더 지울 것이 없는 HTML을 만든다.
*/
const SAVE_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "ul",
  "li",
  "table",
  "tr",
  "th",
  "td",
  "br",
  "strong",
];
/** 예전에 등록한 본문을 보일 때만 더 받는다 */
const VIEW_TAGS = [...SAVE_TAGS, "thead", "tbody"];

const BLOCK_SELECTOR =
  "p,h1,h2,h3,h4,h5,h6,ul,ol,li,table,div,section,article,blockquote,dl,dt,dd,pre,header,footer,main,center,form";
const DROP_SELECTOR =
  "style,script,title,meta,link,template,noscript,img,svg,object,iframe,button,input,select,textarea";
/** 이 태그가 하나라도 있으면 HTML 코드로 본다 */
const CODE_PATTERN =
  /<\s*(p|h[1-6]|ul|ol|li|table|tr|td|br|strong|div|html|body)\b[^>]*>/i;
/** 제목으로 볼 수 있는 가장 긴 글 — 넘으면 본문 문장이다 */
const HEADING_MAX = 60;

interface Block {
  tag: "h1" | "h2" | "h3" | "h4" | "p" | "li" | "table";
  html: string;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const collapse = (text: string) => text.replace(/\s+/g, " ");

function tidyInline(html: string) {
  return html
    .replace(/<strong>(\s*)<\/strong>/g, "$1")
    .replace(/\s*<br>\s*/g, "<br>")
    .replace(/^(?:<br>|\s)+|(?:<br>|\s)+$/g, "")
    .replace(/ {2,}/g, " ");
}

function textOf(html: string) {
  return collapse(
    new DOMParser().parseFromString(html.replace(/<br>/g, " "), "text/html")
      .body.textContent ?? ""
  ).trim();
}

/** 구글 문서는 전체를 `<b style="font-weight:normal">`로 감싼다 — 스타일이 태그보다 먼저다 */
function isBold(element: HTMLElement) {
  const weight = element.style?.fontWeight;
  if (weight) return weight.startsWith("bold") || Number(weight) >= 600;
  return element.tagName === "B" || element.tagName === "STRONG";
}

function inlineHtml(node: Node, isInBold: boolean): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(collapse(node.textContent ?? ""));
  }
  if (!(node instanceof Element)) return "";
  if (node.tagName === "BR") return "<br>";
  const bold = !isInBold && isBold(node as HTMLElement);
  const inner = [...node.childNodes]
    .map((child) => inlineHtml(child, isInBold || bold))
    .join("");
  return bold && inner.trim() ? `<strong>${inner}</strong>` : inner;
}

/** 표 칸 안의 문단 · 목록은 줄바꿈으로 잇는다 */
function cellHtml(cell: Element) {
  return toBlocks(cell)
    .map((block) => {
      if (block.tag === "table") return escapeHtml(textOf(block.html));
      return block.tag === "li" ? `· ${block.html}` : block.html;
    })
    .join("<br>");
}

/** 합친 칸은 첫 칸에 글을 두고 나머지를 빈 칸으로 채워 모든 줄의 칸 수를 맞춘다 */
function tableHtml(table: HTMLTableElement) {
  const grid: Array<Array<{ tag: string; html: string }>> = [];
  [...table.rows].forEach((row, rowIndex) => {
    grid[rowIndex] ??= [];
    let column = 0;
    [...row.cells].forEach((cell) => {
      while (grid[rowIndex][column]) column += 1;
      const tag = cell.tagName.toLowerCase();
      const html = cellHtml(cell);
      // rowSpan 0은 「끝까지」다
      const rowSpan = Math.min(
        cell.rowSpan || table.rows.length,
        table.rows.length - rowIndex
      );
      for (let y = 0; y < rowSpan; y += 1) {
        grid[rowIndex + y] ??= [];
        for (let x = 0; x < cell.colSpan; x += 1) {
          grid[rowIndex + y][column + x] = {
            tag,
            html: x === 0 && y === 0 ? html : "",
          };
        }
      }
      column += cell.colSpan;
    });
  });
  return rowsToTable(grid.filter((cells) => cells.some((cell) => cell?.html)));
}

function rowsToTable(rows: Array<Array<{ tag: string; html: string }>>) {
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((cells) => cells.length));
  return rows
    .map((cells) => {
      const filled = Array.from({ length: width }, (_, index) => {
        const cell = cells[index] ?? { tag: "td", html: "" };
        return `<${cell.tag}>${cell.html}</${cell.tag}>`;
      });
      return `<tr>${filled.join("")}</tr>`;
    })
    .join("");
}

/** 화면에 보이는 순서대로 문단 · 제목 · 목록 · 표만 뽑는다 */
function toBlocks(root: Element): Array<Block> {
  const blocks: Array<Block> = [];
  let buffer = "";

  const push = (tag: Block["tag"], html: string) => {
    const tidy = tag === "table" ? html : tidyInline(html);
    if (textOf(tidy)) blocks.push({ tag, html: tidy });
  };
  const flush = () => {
    push("p", buffer);
    buffer = "";
  };
  const listItems = (list: Element) => {
    const isOrdered = list.tagName === "OL";
    let order = isOrdered ? (list as HTMLOListElement).start : 0;
    [...list.children].forEach((child) => {
      // 목록 안의 목록이 li 밖에 놓이는 글도 있다(워드 웹)
      if (child.tagName !== "LI") {
        blocks.push(...toBlocks(wrap(child)));
        return;
      }
      toBlocks(child).forEach((block, index) => {
        if (index > 0 || block.tag === "table") {
          blocks.push(block);
        } else if (!isOrdered) {
          blocks.push({ tag: "li", html: block.html });
        } else {
          const hasNumber = /^(\d+[.)]|[①-⑳]|[가-하]\.)/.test(
            textOf(block.html)
          );
          blocks.push({
            tag: "p",
            html: hasNumber ? block.html : `${order}. ${block.html}`,
          });
        }
      });
      order += 1;
    });
  };

  root.childNodes.forEach((node) => {
    if (!(node instanceof Element)) {
      buffer += inlineHtml(node, false);
      return;
    }
    const tag = node.tagName;
    if (tag === "TABLE") {
      flush();
      push("table", tableHtml(node as HTMLTableElement));
    } else if (tag === "UL" || tag === "OL") {
      flush();
      listItems(node);
    } else if (node.querySelector(BLOCK_SELECTOR)) {
      flush();
      blocks.push(...toBlocks(node));
    } else if (/^H[1-6]$/.test(tag)) {
      flush();
      const level = Math.min(Number(tag[1]), 4) as 1 | 2 | 3 | 4;
      push(`h${level}`, inlineHtml(node, true));
    } else if (tag === "LI") {
      flush();
      push("li", inlineHtml(node, false));
    } else if (node.matches(BLOCK_SELECTOR)) {
      flush();
      const html = inlineHtml(node, false);
      // 워드의 글머리 기호 목록은 <p class="MsoListParagraph">· 글</p>로 온다
      const bullet = /^MsoList/.test(node.className)
        ? /^(?:&nbsp;|\s)*[·•▪§o]\s+/
        : null;
      if (bullet?.test(html)) push("li", html.replace(bullet, ""));
      else push("p", html);
    } else {
      buffer += inlineHtml(node, false);
    }
  });
  flush();
  return blocks;
}

function wrap(element: Element) {
  const holder = document.implementation.createHTMLDocument("").body;
  holder.append(element.cloneNode(true));
  return holder;
}

function blocksToHtml(blocks: Array<Block>) {
  let html = "";
  blocks.forEach((block, index) => {
    if (block.tag !== "li") {
      html += `<${block.tag}>${block.html}</${block.tag}>`;
      return;
    }
    if (blocks[index - 1]?.tag !== "li") html += "<ul>";
    html += `<li>${block.html}</li>`;
    if (blocks[index + 1]?.tag !== "li") html += "</ul>";
  });
  return html;
}

/** 「제3조(…)」 · 「부칙」, 처리방침과 마케팅 동의는 「1. 처리 목적」도 제목으로 본다 */
export function isTermsHeading(text: string, type: TermsType) {
  if (/^제\d+조/.test(text) || text === "부칙") return true;
  return (
    (type === "PRIVACY_POLICY" ||
      type === "ADVERTISING_CONSENT" ||
      type === "MARKETING_CONSENT") &&
    /^\d+\. [^\t]{1,40}$/.test(text)
  );
}
export const isTermsChapter = (text: string) => /^제\d+장/.test(text);

/** 제목 태그 없이 온 글의 첫 줄 · 장 · 조를 제목으로 올린다 */
function promoteHeadings(blocks: Array<Block>, type: TermsType): Array<Block> {
  return blocks.map((block, index) => {
    if (block.tag !== "p" || block.html.includes("<br>")) return block;
    const text = textOf(block.html);
    if (text.length > HEADING_MAX) return block;
    const plain = escapeHtml(text);
    if (index === 0 && text.length < 50) return { tag: "h2", html: plain };
    if (isTermsChapter(text)) return { tag: "h3", html: plain };
    if (isTermsHeading(text, type)) return { tag: "h4", html: plain };
    return block;
  });
}

function parseBody(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  body.querySelectorAll(DROP_SELECTOR).forEach((node) => node.remove());
  return body;
}

/** 편집 중인 본문 → 저장할 HTML */
export function normalizeTermsHtml(html: string) {
  return blocksToHtml(toBlocks(parseBody(html)));
}

/** `**굵게**` */
const inlineText = (text: string) =>
  escapeHtml(collapse(text).trim()).replace(
    /\*\*(.+?)\*\*/g,
    "<strong>$1</strong>"
  );

/**
 * 일반 글 — 한 줄이 한 문단, 탭으로 나뉜 줄은 표.
 * 약관 원본 파일이 마크다운이라 `#` 제목 · `-` 목록 · `|` 표도 알아본다.
 */
function textToBlocks(text: string): Array<Block> {
  const blocks: Array<Block> = [];
  let rows: Array<Array<string>> = [];
  const flushRows = () => {
    if (rows.length === 0) return;
    const width = Math.max(...rows.map((cells) => cells.length));
    const filled = rows.map((cells) =>
      // 세로로 합친 칸은 글로 복사하면 앞 칸이 빠진다 — 왼쪽을 채운다
      [...Array<string>(width - cells.length).fill(""), ...cells].map(
        (cell) => ({ tag: "td", html: inlineText(cell) })
      )
    );
    blocks.push({ tag: "table", html: rowsToTable(filled) });
    rows = [];
  };

  text
    .replace(/^\uFEFF/, "")
    .split(/\r\n|\r|\n/)
    .forEach((line) => {
      const trimmed = line.trim().replace(/^>\s*/, "");
      if (/^\|.*\|$/.test(trimmed)) {
        if (!/^[|\s:-]+$/.test(trimmed)) {
          rows.push(trimmed.slice(1, -1).split("|"));
        }
        return;
      }
      if (trimmed && line.includes("\t") && /\S\t+\S/.test(line)) {
        rows.push(line.replace(/\s+$/, "").split("\t"));
        return;
      }
      flushRows();
      if (!trimmed || /^-{3,}$/.test(trimmed)) return;
      const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
      const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
      if (heading) {
        const plain = escapeHtml(heading[2].replace(/\*\*/g, ""));
        const level = Math.min(heading[1].length, 4) as 1 | 2 | 3 | 4;
        blocks.push({ tag: `h${level}`, html: plain });
      } else if (bullet) {
        // 「- 1. …」은 번호가 이미 있어 점을 또 찍지 않는다
        blocks.push({
          tag: /^\d+\./.test(bullet[1]) ? "p" : "li",
          html: inlineText(bullet[1]),
        });
      } else {
        blocks.push({ tag: "p", html: inlineText(trimmed) });
      }
    });
  flushRows();
  return blocks;
}

/** 붙여 넣은 것(워드 · 웹 화면 · HTML 코드 · 일반 글) → 저장할 HTML. 글이 없으면 빈 문자열 */
export function pastedToTermsHtml(
  clipboard: { html: string; text: string },
  type: TermsType
) {
  const source = CODE_PATTERN.test(clipboard.text)
    ? clipboard.text
    : clipboard.html;
  let blocks = source ? toBlocks(parseBody(source)) : [];
  if (blocks.length === 0) blocks = textToBlocks(clipboard.text);
  return blocksToHtml(promoteHeadings(blocks, type));
}

/** 서버가 준 본문 → 화면에 그릴 HTML(한 번 더 정화). 예전 일반 글(TEXT)은 문단으로 바꾼다 */
export function toViewHtml(
  content: string,
  format: TermsContentFormat | null | undefined,
  type: TermsType
) {
  const isText = format === "TEXT" || (!format && !CODE_PATTERN.test(content));
  const html = isText
    ? blocksToHtml(promoteHeadings(textToBlocks(content), type))
    : content;
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: VIEW_TAGS,
    ALLOWED_ATTR: ["colspan", "rowspan"],
    ALLOW_DATA_ATTR: false,
  });
}

/** 「1. …」 항목은 조 · 항보다 한 칸 들여 보인다 */
export const indentTermsItems = (html: string) =>
  html.replace(/<p>(?=\d{1,2}\. )/g, '<p class="pl-5">');

export interface TermsLine {
  text: string;
  /** 제목 태그로 적은 줄(맨 위 문서 제목은 뺀다) */
  isHeading: boolean;
}

/** 비교와 시행일 찾기에 쓰는 줄 목록 — 표는 한 줄이 한 줄, 칸은 탭으로 잇는다 */
export function toTermsLines(html: string): Array<TermsLine> {
  const lines: Array<TermsLine> = [];
  toBlocks(parseBody(html)).forEach((block, index) => {
    if (block.tag === "table") {
      const { body } = new DOMParser().parseFromString(
        `<table>${block.html}</table>`,
        "text/html"
      );
      body.querySelectorAll("tr").forEach((row) => {
        const text = [...row.children]
          .map((cell) => textOf(cell.innerHTML))
          .join("\t");
        lines.push({ text, isHeading: false });
      });
      return;
    }
    block.html.split("<br>").forEach((part) => {
      const text = textOf(part);
      if (text) {
        lines.push({ text, isHeading: index > 0 && block.tag[0] === "h" });
      }
    });
  });
  return lines;
}
