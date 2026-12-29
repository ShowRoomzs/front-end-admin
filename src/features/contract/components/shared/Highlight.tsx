/** 검색한 글자를 파랗게 — 「<mark>다은</mark>의 화장대」 */
export default function Highlight(props: { text: string; keyword: string }) {
  const { text, keyword } = props;
  const word = keyword.trim();
  const index = word ? text.toLowerCase().indexOf(word.toLowerCase()) : -1;
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark className="bg-transparent font-semibold text-sz-accent-600">
        {text.slice(index, index + word.length)}
      </mark>
      {text.slice(index + word.length)}
    </>
  );
}
