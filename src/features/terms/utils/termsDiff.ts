import type { TermsType } from "@/features/terms/types/terms";
import {
  isTermsChapter,
  isTermsHeading,
  type TermsLine,
} from "@/features/terms/utils/termsHtml";

/*
  앞 버전과 바뀐 곳(시안 10의 `diff`) — 조(처리방침은 장)마다 묶고 바뀐 문장만 지운 말 · 더한 말로 나눈다.
  서버 비교(AJ-42)가 생기면 네 화면이 같은 결과를 쓰도록 이 파일을 그 응답으로 바꾼다.
*/
export interface DiffPart {
  kind: "same" | "del" | "ins";
  text: string;
}
export interface DiffGroup {
  heading: string;
  rows: Array<Array<DiffPart>>;
}
export interface TermsDiff {
  count: number;
  groups: Array<DiffGroup>;
}

interface Step {
  kind: DiffPart["kind"];
  before: number;
  after: number;
}

/** 이만큼 같은 말이 있으면 새로 쓴 문장이 아니라 고친 문장으로 본다 */
const SAME_SENTENCE_RATIO = 0.4;

/** 가장 긴 공통 부분으로 같은 것 · 지운 것 · 더한 것을 차례대로 늘어놓는다 */
function compare(before: Array<string>, after: Array<string>): Array<Step> {
  let head = 0;
  let tail = 0;
  while (
    head < before.length &&
    head < after.length &&
    before[head] === after[head]
  ) {
    head += 1;
  }
  while (
    tail < before.length - head &&
    tail < after.length - head &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  ) {
    tail += 1;
  }
  const rows = before.length - head - tail;
  const cols = after.length - head - tail;
  const width = cols + 1;
  const table = new Uint32Array((rows + 1) * width);
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      table[i * width + j] =
        before[head + i] === after[head + j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }

  const steps: Array<Step> = [];
  for (let i = 0; i < head; i += 1) {
    steps.push({ kind: "same", before: i, after: i });
  }
  let i = 0;
  let j = 0;
  while (i < rows || j < cols) {
    const step = { before: head + i, after: head + j };
    if (i < rows && j < cols && before[head + i] === after[head + j]) {
      steps.push({ kind: "same", ...step });
      i += 1;
      j += 1;
    } else if (
      i < rows &&
      (j >= cols || table[(i + 1) * width + j] >= table[i * width + j + 1])
    ) {
      steps.push({ kind: "del", ...step });
      i += 1;
    } else {
      steps.push({ kind: "ins", ...step });
      j += 1;
    }
  }
  for (let k = 0; k < tail; k += 1) {
    steps.push({
      kind: "same",
      before: before.length - tail + k,
      after: after.length - tail + k,
    });
  }
  return steps;
}

function compareWords(before: string, after: string) {
  const a = before.split(" ");
  const b = after.split(" ");
  const parts: Array<DiffPart> = [];
  let same = 0;
  compare(a, b).forEach((step) => {
    const word = step.kind === "ins" ? b[step.after] : a[step.before];
    if (step.kind === "same") same += 1;
    const last = parts[parts.length - 1];
    if (last?.kind === step.kind) last.text += ` ${word}`;
    else parts.push({ kind: step.kind, text: word });
  });
  return { parts, ratio: same / Math.max(a.length, b.length) };
}

/** 표 줄은 칸 사이를 「 · 」로 보인다 */
const show = (line: TermsLine) =>
  line.text.split("\t").filter(Boolean).join(" · ");

export function diffTerms(
  before: Array<TermsLine>,
  after: Array<TermsLine>,
  type: TermsType
): TermsDiff {
  const steps = compare(
    before.map((line) => line.text),
    after.map((line) => line.text)
  );
  const groups: Array<DiffGroup> = [];
  let heading = "";
  let count = 0;

  const put = (parts: Array<DiffPart>) => {
    if (groups[groups.length - 1]?.heading !== heading) {
      groups.push({ heading, rows: [] });
    }
    groups[groups.length - 1].rows.push(parts);
    count += 1;
  };
  const isHeading = (line: TermsLine) =>
    !isTermsChapter(line.text) &&
    (line.isHeading || isTermsHeading(line.text, type));

  let index = 0;
  while (index < steps.length) {
    if (steps[index].kind === "same") {
      const line = after[steps[index].after];
      if (isHeading(line)) heading = line.text;
      index += 1;
      continue;
    }
    const removed: Array<TermsLine> = [];
    const added: Array<TermsLine> = [];
    while (index < steps.length && steps[index].kind !== "same") {
      const step = steps[index];
      if (step.kind === "del") removed.push(before[step.before]);
      else added.push(after[step.after]);
      index += 1;
    }

    const putRemoved = (line: TermsLine) =>
      put([{ kind: "del", text: show(line) }]);

    added.forEach((line, addedIndex) => {
      if (isHeading(line)) heading = line.text;
      let best = -1;
      let match: ReturnType<typeof compareWords> | null = null;
      removed.forEach((candidate, k) => {
        const words = compareWords(show(candidate), show(line));
        if (words.ratio > (match?.ratio ?? SAME_SENTENCE_RATIO)) {
          match = words;
          best = k;
        }
      });
      if (best > 0) removed.splice(0, best).forEach(putRemoved);
      if (match) {
        removed.shift();
        put((match as ReturnType<typeof compareWords>).parts);
        return;
      }
      if (removed.length > 0 && removed.length >= added.length - addedIndex) {
        putRemoved(removed.shift()!);
      }
      put([{ kind: "ins", text: show(line) }]);
    });
    removed.forEach(putRemoved);
  }
  return { count, groups };
}
