import { parseServerDateTime } from "@/common/utils/formatDate";
import type {
  MemberRetention,
  SanctionTerm,
} from "@/features/memberShared/types";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

/*
  서버 시각은 전부 UTC 순간(`…Z`)이다 — parseServerDateTime 후 KST로 고정한다.
  - 이벤트 시각(가입 · 승인 · 정지 · 이력 · 메모 · 접속) = `now()`.
  - 기한(자동 해제 · 이의 신청 기한 · 조정 합의 기한) = 서버가 한국 날짜 00:00 · 23:59:59로 계산해 UTC로 바꾼 값
    (10.22 23:59 KST → `2026-10-22T14:59:59Z`). 문자열을 그대로 읽으면 9시간 이르게 보인다.
  - 날짜(정지 종료일 `endsOn` · 정산 지급일 `payoutDueDate`) = LocalDate(KST 날짜) — UTC 0시로 읽혀도 KST로는 같은 날이다.
*/

function kst(value: string) {
  return parseServerDateTime(value).utcOffset(9);
}

/** 이벤트 날짜 — 2026.07.28 */
export function eventDate(value: string | null | undefined): string {
  return value ? kst(value).format("YYYY.MM.DD") : "—";
}

/** 이벤트 시각 — 2026.08.14 08:12 */
export function eventDateTime(value: string | null | undefined): string {
  return value ? kst(value).format("YYYY.MM.DD HH:mm") : "—";
}

/** 이벤트 날짜 짧게 — 08.16 */
export function eventMonthDay(value: string | null | undefined): string {
  return value ? kst(value).format("MM.DD") : "—";
}

/** 기한 · 입력 날짜(KST 달력) — 2026.10.22 */
export function wallDate(value: string | null | undefined): string {
  return value ? kst(value).format("YYYY.MM.DD") : "—";
}

/** 기한 짧게(KST 달력) — 09.17 */
export function wallMonthDay(value: string | null | undefined): string {
  return value ? kst(value).format("MM.DD") : "—";
}

/** 정지 기간 — 「2026.07.30 ~ 08.29」 */
export function suspensionPeriod(
  suspendedAt: string,
  term: Pick<SanctionTerm, "endsOn"> | null
): string {
  const start = eventDate(suspendedAt);
  if (!term?.endsOn) return `${start}부터 · 끝나는 날 없음`;
  const isSameYear = start.slice(0, 4) === wallDate(term.endsOn).slice(0, 4);
  return `${start} ~ ${isSameYear ? wallMonthDay(term.endsOn) : wallDate(term.endsOn)}`;
}

/** 탈퇴한 뒤 기록을 지우는 날 — 「2031.07.02까지」, 탈퇴일을 모르면 「5년 동안」 */
export function retentionText(
  withdrawnAt: string | null | undefined,
  years: number
): string {
  return withdrawnAt
    ? `${kst(withdrawnAt).add(years, "year").format("YYYY.MM.DD")}까지`
    : `${years}년 동안`;
}

/** 오늘(KST) — `<input type="date">` 값 형식 YYYY-MM-DD */
export function todayKst(): string {
  return dayjs().utcOffset(9).format("YYYY-MM-DD");
}

/** YYYY-MM-DD 입력값을 시안 표기 YYYY.MM.DD로 */
export function inputDateLabel(value: string): string {
  return value ? value.replaceAll("-", ".") : "";
}

/** 3,180,000원 */
export function won(amount: number | null | undefined): string {
  return amount === null || amount === undefined
    ? "—"
    : `${amount.toLocaleString("ko-KR")}원`;
}

/** 1,840 */
export function count(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : value.toLocaleString("ko-KR");
}

/** 외부 링크 표기 — 프로토콜을 떼어 시안처럼 `glowlab.co.kr`로 */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** 외부 링크로 열 수 있는 주소 — 프로토콜이 없으면 붙인다 */
export function externalHref(url: string): string {
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

/** 탈퇴한 회원의 「사업자 · 정산 정보」 자리 */
export function withdrawnBusinessNote(
  retention: MemberRetention | null
): string {
  return retention?.keepUntil
    ? `${inputDateLabel(retention.keepUntil)}까지 따로 보관한 뒤 파기합니다. 이 화면에서는 볼 수 없습니다.`
    : "파기했습니다. 이 화면에서는 볼 수 없습니다.";
}

/** 탈퇴한 회원의 「거래 기록」 줄 */
export function withdrawnRecordsText(
  retention: MemberRetention | null
): string {
  return retention?.keepUntil
    ? `${inputDateLabel(retention.keepUntil)}까지 따로 보관`
    : "주문 · 정산 · 계약 기록은 남아 있음";
}
