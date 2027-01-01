import { formatEventTime } from "@/common/utils/dueText";
import {
  formatDateTimeShort,
  parseServerDateTime,
} from "@/common/utils/formatDate";
import type {
  AdminPostDetail,
  AdminPostReport,
  AdminPostSuspension,
} from "@/features/post/types";

/** 「3조 4항 · 의약품 · 의료기기 오인 표현」 — 서버 문구에서 문서 이름을 뺀다 */
export function formatClause(label: string | null): string {
  return (label ?? "")
    .replace(/^서비스 운영정책\s*—\s*커뮤니티 장\s*/, "")
    .replace(/\s*—\s*/, " · ");
}

/** 「2026.08.11 21:05 · 21:20 수정」 — 다른 날 고쳤으면 날짜까지 */
export function formatPostedAt(post: AdminPostDetail): string {
  if (!post.publishedAt) return "";
  const posted = formatDateTimeShort(post.publishedAt);
  if (!post.editedAt) return posted;
  const isSameDay = parseServerDateTime(post.publishedAt).isSame(
    parseServerDateTime(post.editedAt),
    "day"
  );
  const edited = isSameDay
    ? parseServerDateTime(post.editedAt).format("HH:mm")
    : formatEventTime(post.editedAt);
  return `${posted} · ${edited} 수정`;
}

/** 「08.10 14:20 · 김운영」 */
export const formatHandled = (at: string | null, by: string | null) =>
  [formatEventTime(at), by].filter(Boolean).join(" · ");

/** 진행 중인 노출 중지, 없으면 가장 최근 것. 공구 게시물은 공구 쪽 기록으로 본다 */
export function getSuspension(
  post: AdminPostDetail
): Pick<
  AdminPostSuspension,
  | "reasonLabel"
  | "policyRef"
  | "suspendedAt"
  | "suspendedByName"
  | "appealDeadline"
  | "resolvedAt"
  | "resolvedByName"
> | null {
  const hidden = post.groupBuy?.hidden;
  if (hidden) {
    return {
      reasonLabel: hidden.reasonLabel,
      policyRef: null,
      suspendedAt: hidden.hiddenAt,
      suspendedByName: hidden.hiddenByName,
      appealDeadline: null,
      resolvedAt: null,
      resolvedByName: null,
    };
  }
  const list = post.suspensions ?? [];
  return list.find((item) => item.open) ?? list[0] ?? null;
}

export interface ReasonCount {
  label: string;
  count: number;
}

/** 사유별 건수 — 많은 순 */
export function countReasons(
  reports: Array<AdminPostReport>
): Array<ReasonCount> {
  const counts = new Map<string, number>();
  reports.forEach((report) => {
    const label = report.reasonLabel ?? "기타";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  });
  return Array.from(counts, ([label, count]) => ({ label, count })).sort(
    (a, b) => b.count - a.count
  );
}
