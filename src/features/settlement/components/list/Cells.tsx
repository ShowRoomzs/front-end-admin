import { LINK_CLASS } from "@/common/components/Panel/panelStyle";

/** 칸 글자 — 길면 …로 줄고 마우스를 올리면 전체가 보인다. 검색어와 맞는 부분은 파랑 */
export function Mark(props: { text: string | null; keyword?: string }) {
  const { text, keyword = "" } = props;
  if (!text) return <span className="text-sz-n-500">—</span>;
  const at = keyword ? text.toLowerCase().indexOf(keyword.toLowerCase()) : -1;
  if (at < 0) return <span title={text}>{text}</span>;
  return (
    <span title={text}>
      {text.slice(0, at)}
      <b className="font-medium text-sz-accent-600">
        {text.slice(at, at + keyword.length)}
      </b>
      {text.slice(at + keyword.length)}
    </span>
  );
}

/** 표 위 안내 줄(46px) — 「「하린」 검색 결과 3건 · 검색 지우기」 */
export function ResultBar(props: {
  title: string;
  note?: string;
  clearLabel: string;
  onClear: () => void;
}) {
  const { title, note, clearLabel, onClear } = props;
  return (
    <div className="flex h-[46px] shrink-0 items-center gap-2 border-b border-sz-n-200 px-5 text-[13px] text-sz-n-600">
      <b className="font-semibold text-sz-n-900">{title}</b>
      {note}
      <button
        type="button"
        className={`${LINK_CLASS} ml-1.5`}
        onClick={onClear}
      >
        {clearLabel}
      </button>
    </div>
  );
}
