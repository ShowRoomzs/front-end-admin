import { parseServerDateTime } from "@/common/utils/formatDate";
import dayjs from "dayjs";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 금액 + 원 — 「150,528원」 */
export function won(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

/** 메시지 시각 — 「14:02」 */
export function formatTime(date: string) {
  return parseServerDateTime(date).format("HH:mm");
}

/** 「09.09 10:52」 */
export function formatMonthDayTime(date: string) {
  return parseServerDateTime(date).format("MM.DD HH:mm");
}

/*
  기한 — 운영자 · 회원이 넣은 시각과 거기서 나온 기한(합의 기한 · 소명 기한 · 집행 예정 · 자동 해제 ·
  이의 신청 기한)도 서버가 UTC 순간(`…Z`)으로 내린다. 한국 날짜 23:59:59로 계산한 기한은
  `…T14:59:59Z`로 오므로 KST로 고정해 읽는다(정지 종료일 `endsOn`은 LocalDate — KST로 읽어도 같은 날).
*/
function kst(date: string) {
  return parseServerDateTime(date).utcOffset(9);
}

/** KST 기한 — 「08.13」 */
export function formatKstMonthDay(date: string) {
  return kst(date).format("MM.DD");
}

/** KST 기한 — 「08.13 23:59」 */
export function formatKstMonthDayTime(date: string) {
  return kst(date).format("MM.DD HH:mm");
}

/** 날짜 구분선 키 — 같은 날의 메시지를 한 줄 아래에 묶는다 */
export function dayKey(date: string) {
  return parseServerDateTime(date).format("YYYY-MM-DD");
}

/** 날짜 줄 — 「오늘」 · 「08.12 수요일」 · 지난해면 「2025.08.12 화요일」 */
export function formatDayMark(date: string) {
  const target = parseServerDateTime(date);
  const now = dayjs();
  if (target.isSame(now, "day")) return "오늘";
  const day = target.isSame(now, "year") ? "MM.DD" : "YYYY.MM.DD";
  return `${target.format(day)} ${WEEKDAYS[target.day()]}요일`;
}

/** 시안 `.cs-time` — 오늘은 「10:05」, 올해는 「09.24」, 그 전은 「2025.09.24」 */
export function formatListTime(date: string | null) {
  if (!date) {
    return "";
  }
  const target = parseServerDateTime(date);
  const now = dayjs();
  if (target.isSame(now, "day")) {
    return target.format("HH:mm");
  }
  if (target.isSame(now, "year")) {
    return target.format("MM.DD");
  }
  return target.format("YYYY.MM.DD");
}

/** 시안 표기 — 「412KB」 · 「1.2MB」 */
export function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes}B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)}KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(1)}MB`;
  }
  return `${(mb / 1024).toFixed(1)}GB`;
}

/**
 * 주격 조사 「이/가」 — 「뷰티_소연이」 · 「글로우랩이」 · 「하나가」.
 * 받침을 판정할 수 없는 끝 글자(영문 · 숫자)는 「이(가)」로 둔다.
 */
export function withSubjectParticle(name: string) {
  const last = name.charCodeAt(name.length - 1);
  if (last >= 0xac00 && last <= 0xd7a3) {
    return `${name}${(last - 0xac00) % 28 === 0 ? "가" : "이"}`;
  }
  return `${name}이(가)`;
}

/** 서버는 「운영팀 · 김운영」으로 준다 — 이름만. 시스템이 보낸 글은 「자동 안내」 */
export function operatorLabel(operatorName: string | null) {
  return operatorName?.replace(/^운영팀\s*·\s*/, "") || "자동 안내";
}

/** 빈 줄로 나눈 문단 — 카드에서는 문단 사이를 좁힌다 */
export const splitParagraphs = (text: string | null) =>
  (text ?? "").split(/\n\s*\n/);
