import { parseServerDateTime } from "@/common/utils/formatDate";

/** 목록 둘째 줄 날짜 — 대기는 「09.16」, 처리한 신청은 해가 바뀔 수 있어 「26.09.08」 */
export function formatSubmittedDate(at: string, isPending: boolean) {
  return parseServerDateTime(at).format(isPending ? "MM.DD" : "YY.MM.DD");
}

export function formatMonthDay(at: string | null) {
  return at ? parseServerDateTime(at).format("MM.DD") : "";
}
