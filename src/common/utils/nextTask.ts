/**
 * 처리한 뒤 열 다음 일(DS 14장) — 방금 처리한 일 바로 아래, 맨 아래였으면 맨 위. 남은 일이 없으면 null.
 * `ids`는 화면에 보이는 순서대로의 처리할 일이다(처리한 일이 들어 있어도 된다).
 */
export function getNextTaskId(
  ids: Array<number>,
  processedId: number
): number | null {
  const index = ids.indexOf(processedId);
  const rest = ids.filter((id) => id !== processedId);
  if (rest.length === 0) return null;
  return index >= 0 && index < rest.length ? rest[index] : rest[0];
}
