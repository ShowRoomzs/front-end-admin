import { describeDueDate, toKstDate } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { MENU_STAGE, TODO_QUEUES } from "@/features/home/constants/labels";
import type { AdminHomeTodoRow, TodoStage } from "@/features/home/types";

export function stageOf(row: AdminHomeTodoRow): TodoStage {
  return TODO_QUEUES[row.queue]?.stage ?? MENU_STAGE[row.menu] ?? "MEMBER";
}

/** 급한 일 = 지금 처리(실패 · 기한 초과 · 집행 대기) + 곧 마감 */
export function isUrgent(row: AdminHomeTodoRow) {
  return row.urgency !== "WAITING";
}

export function isDueSoon(row: AdminHomeTodoRow) {
  return row.urgency === "DUE_SOON";
}

/** 묶음 행(「외 N건」)이 있어 줄 수가 아니라 건수를 더한다 */
export function countOf(rows: Array<AdminHomeTodoRow>) {
  return rows.reduce((sum, row) => sum + row.count, 0);
}

export type TextTone = "danger" | "warn" | undefined;

const SEPARATOR = " · ";

/** 급한 일 한 줄의 이름 — 「지급 실패」. 모르는 큐는 서버 제목 앞부분 */
export function urgentName(row: AdminHomeTodoRow) {
  const meta = TODO_QUEUES[row.queue];
  if (!meta) return row.title.split(SEPARATOR)[0];
  // 문의의 이름은 기한 초과일 때만 맞다
  if (row.queue === "INQUIRY" && row.urgency !== "OVERDUE") return meta.label;
  return meta.urgentLabel ?? meta.label;
}

/** 급한 일 한 줄의 대상 — 서버 제목 「환불 실패 · ORD-…」의 뒷부분과 보조 글 */
export function urgentSubject(row: AdminHomeTodoRow) {
  const folded = row.title.match(/외 \d+건$/);
  if (folded) return folded[0];
  const at = row.title.indexOf(SEPARATOR);
  const subject = at === -1 ? null : row.title.slice(at + SEPARATOR.length);
  switch (row.queue) {
    case "INQUIRY":
      // 제목은 문의 유형, 보조 글은 「번호 · 본문 앞부분」 — 「번호 · 유형」으로 적는다
      return [row.detail?.split(SEPARATOR)[0], subject]
        .filter(Boolean)
        .join(SEPARATOR);
    case "OPEN_REVIEW":
    case "BRAND_APPLICATION":
    case "CREATOR_APPLICATION":
      return subject ?? "";
    default:
      return [subject, row.detail].filter(Boolean).join(SEPARATOR);
  }
}

/** 기한 날짜 — `dueAt`이 없는 행만 「마감 12.28」을 기준일에서 가까운 해로 읽는다(연도가 없다) */
function parseDue(row: AdminHomeTodoRow, asOf: string) {
  const today = toKstDate(parseServerDateTime(asOf));
  if (row.dueAt) {
    const due = toKstDate(parseServerDateTime(row.dueAt));
    return { due, daysLeft: due.diff(today, "day") };
  }
  const match = row.dueText?.match(/(\d{2})\.(\d{2})$/);
  if (!match) return null;
  // 1일로 옮긴 뒤 월 · 일을 맞춘다 — 31일에서 짧은 달로 바꾸면 날짜가 넘어간다
  let due = today
    .date(1)
    .month(Number(match[1]) - 1)
    .date(Number(match[2]));
  const gap = due.diff(today, "day");
  if (gap > 183) due = due.subtract(1, "year");
  if (gap < -183) due = due.add(1, "year");
  return { due, daysLeft: due.diff(today, "day") };
}

/** 오른쪽 글자 — 「3일 지남」 「1시간 대기」 「오늘까지」 「09.21까지」(오늘 · 내일까지만 노랑 — 시안 00) */
export function urgentTime(
  row: AdminHomeTodoRow,
  asOf: string,
  holidays: ReadonlySet<string> | null
): { text: string; tone: TextTone } {
  if (row.urgency === "FAILED") {
    return { text: row.ageText?.replace("경과", "지남") ?? "", tone: "danger" };
  }
  if (row.urgency === "EXECUTION_PENDING") {
    return { text: row.ageText?.replace("경과", "대기") ?? "", tone: "warn" };
  }
  const due = parseDue(row, asOf);
  if (row.urgency === "OVERDUE") {
    // 1:1 문의는 하루가 지나기 전까지 넘긴 시간으로 적는다
    const hours =
      row.queue === "INQUIRY" && row.dueAt
        ? parseServerDateTime(asOf).diff(parseServerDateTime(row.dueAt), "hour")
        : NaN;
    let text = row.dueText || !row.ageText ? "" : row.ageText;
    if (hours >= 24) {
      // 1:1 문의 목록과 같이 영업일로 센다
      const dueDate = toKstDate(
        parseServerDateTime(asOf).subtract(hours, "hour")
      );
      text = describeDueDate(dueDate, "business", holidays).text;
    } else if (hours >= 1) text = `${hours}시간 지남`;
    else if (hours === 0) text = "방금 지남";
    else if (due) text = `${-due.daysLeft}일 지남`;
    return { text, tone: "danger" };
  }
  if (!due) return { text: row.dueText ?? "", tone: undefined };
  const { text, tone } = describeDueDate(due.due, "day", holidays);
  return {
    text,
    tone: tone === "over" ? "danger" : due.daysLeft <= 1 ? "warn" : undefined,
  };
}

export function waitingName(row: AdminHomeTodoRow) {
  return TODO_QUEUES[row.queue]?.label ?? row.title;
}

/** 가장 오래된 건의 경과 — 2건 이상일 때만 「최장」을 붙인다 */
export function waitingAge(row: AdminHomeTodoRow): {
  text: string;
  tone: TextTone;
} {
  const age = row.ageText?.replace(/ ?경과$/, "") ?? "";
  if (!age) return { text: "", tone: undefined };
  const days = Number(age.match(/^(\d+)일$/)?.[1] ?? 0);
  return {
    text: row.count > 1 ? `최장 ${age}` : age,
    tone: TODO_QUEUES[row.queue]?.noDeadline && days > 7 ? "warn" : undefined,
  };
}

const QUEUE_ORDER = Object.keys(TODO_QUEUES);

/** 「그 밖」 — 규칙표 순서. 모르는 큐는 뒤로 */
export function sortWaiting(rows: Array<AdminHomeTodoRow>) {
  const rank = (row: AdminHomeTodoRow) => {
    const index = QUEUE_ORDER.indexOf(row.queue);
    return index === -1 ? QUEUE_ORDER.length : index;
  };
  return [...rows].sort((a, b) => rank(a) - rank(b));
}
