import type { TermsLine } from "@/features/terms/utils/termsHtml";

/** 약관 날짜는 한국 날짜다 — 서버가 KST `LocalDate`로 비교하고 시행일 00:00(KST)에 바꾼다 */
export function kstToday(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** `YYYY-MM-DD`에 날짜를 더한다 */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

/** 2027.01.05 */
export const dotDate = (date: string) => date.replace(/-/g, ".");

/** 본문에 적는 모양 — 「2027. 1. 5.」 */
function bodyDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${year}. ${month}. ${day}.`;
}

/** 아직 채우지 않은 「[20  .  .  .]」 */
const BLANK_PATTERN = /\[20[\s\d.]*\]/;
/** 「2026. 12. 28.부터 시행」 · 「2026년 12월 28일부터 적용」 */
const DATE_PATTERN =
  /(20\d\d)\s*[.년]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})\s*[.일]?(?=\s*부터\s*(?:시행|적용))/;

/** 본문에 적힌 시행일(맨 뒤부터 찾는다). 비워 둔 칸이면 `""`, 적힌 곳이 없으면 `null` */
export function findBodyDate(lines: Array<TermsLine>): string | null {
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (BLANK_PATTERN.test(lines[i].text)) return "";
    const match = lines[i].text.match(DATE_PATTERN);
    if (match) {
      const [, year, month, day] = match;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
  }
  return null;
}

/** 본문의 시행일을 고른 날짜로 바꾼다. 굵게 등으로 글자가 나뉘어 있어도 찾는다 */
export function replaceBodyDate(html: string, date: string): string {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const blocks = [...body.querySelectorAll("p,li,td,th,h1,h2,h3,h4")].reverse();
  for (const block of blocks) {
    const text = block.textContent ?? "";
    const match = text.match(BLANK_PATTERN) ?? text.match(DATE_PATTERN);
    if (match?.index === undefined) continue;

    const start = match.index;
    const end = start + match[0].length;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let offset = 0;
    let isWritten = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = node.nodeValue ?? "";
      const from = Math.max(0, start - offset);
      const to = Math.min(value.length, end - offset);
      if (from < to) {
        node.nodeValue =
          value.slice(0, from) +
          (isWritten ? "" : bodyDate(date)) +
          value.slice(to);
        isWritten = true;
      }
      offset += value.length;
    }
    break;
  }
  return body.innerHTML;
}
