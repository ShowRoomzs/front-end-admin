/**
 * 처리 이력의 이름과 내용을 한 줄로 잇는다.
 * 서버는 내용에 이름을 되풀이하거나(「재발송 도착」 + 「재발송 도착 · …」) 날짜를 2026-11-19로 줄 때가 있다.
 */
export function joinEventText(label: string, detail?: string | null): string {
  const parts = (detail ?? "")
    .split(" · ")
    .map((part) => part.replace(/\b\d{4}-(\d{2})-(\d{2})\b/g, "$1.$2").trim())
    .map((part) =>
      part.endsWith(` ${label}`) ? part.slice(0, -label.length - 1) : part
    )
    .filter((part) => part && part !== label);
  return [label, ...parts].join(" · ");
}
