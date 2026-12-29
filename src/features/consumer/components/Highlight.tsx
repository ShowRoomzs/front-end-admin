/** 검색어와 맞은 부분 — 파란 굵은 글자(시안 12 A3) */
export function Highlight(props: { text: string; keyword: string }) {
  const { text } = props;
  const keyword = props.keyword.trim();
  const start = keyword
    ? text.toLowerCase().indexOf(keyword.toLowerCase())
    : -1;
  if (start < 0) return <>{text}</>;
  const end = start + keyword.length;

  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-transparent font-semibold text-sz-accent-600">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}
