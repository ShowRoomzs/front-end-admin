/** 숫자를 우리말로 읽었을 때 받침이 있는 끝자리 — 영 · 일 · 삼 · 육 · 칠 · 팔 */
const DIGIT_HAS_FINAL = new Set(["0", "1", "3", "6", "7", "8"]);

/** 받침이 있는지. 판정할 수 없는 끝 글자(영문 · 기호)는 null */
function hasFinalConsonant(word: string): boolean | null {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(last)) return DIGIT_HAS_FINAL.has(last);
  // 단위는 우리말로 읽는다 — 500ml(밀리리터) · 300g(그램)
  const unit = word.trim().match(/[0-9](ml|l|cm|mm|m|mg|kg|g)$/i)?.[1];
  if (unit) return unit.toLowerCase().endsWith("g");
  return null;
}

function pick(word: string, withFinal: string, withoutFinal: string) {
  const hasFinal = hasFinalConsonant(word);
  if (hasFinal === null) return `${withFinal}(${withoutFinal})`;
  return hasFinal ? withFinal : withoutFinal;
}

/** 「을/를」 */
export const objectParticle = (word: string) => pick(word, "을", "를");

/** 「과/와」 */
export const withParticle = (word: string) => pick(word, "과", "와");
