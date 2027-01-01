import {
  TERMS_FIRST_VERSION,
  TERMS_NOTICE_DAYS,
  TERMS_UNFAVORABLE_NOTICE_DAYS,
} from "@/features/terms/constants/params";
import type { TermsVersionHistoryItem } from "@/features/terms/types/terms";
import { addDays, dotDate, kstToday } from "@/features/terms/utils/termsDate";

/** 서버 `TermsVersionNumber` — 숫자 최대 3칸. 구간별 숫자로 비교한다(3.10 > 3.9) */
const VERSION_PATTERN = /^\d{1,3}(\.\d{1,3}){1,2}$/;

function compareVersions(a: string, b: string) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const gap = (left[i] ?? 0) - (right[i] ?? 0);
    if (gap !== 0) return gap;
  }
  return 0;
}

/** 등록을 취소한 버전을 뺀 목록 — 취소한 버전은 없던 것으로 보되 번호는 다시 쓰지 못한다 */
export const activeVersions = (versions: Array<TermsVersionHistoryItem>) =>
  versions.filter(({ status }) => status !== "CANCELED");

function highestVersion(versions: Array<TermsVersionHistoryItem>) {
  return versions.reduce<string | null>(
    (max, { versionNumber }) =>
      max === null || compareVersions(versionNumber, max) > 0
        ? versionNumber
        : max,
    null
  );
}

/** 앞 번호의 마지막 숫자 + 1 — 1.2 → 1.3 */
export function nextVersionNumber(versions: Array<TermsVersionHistoryItem>) {
  const highest = highestVersion(versions);
  if (!highest) return TERMS_FIRST_VERSION;
  const segments = highest.split(".").map(Number);
  segments[segments.length - 1] += 1;
  return segments.join(".");
}

/** 버전 번호가 틀렸을 때의 글. 빈 칸은 글 없이 등록만 막는다 */
export function versionError(
  value: string,
  versions: Array<TermsVersionHistoryItem>
): string | null {
  const highest = highestVersion(versions);
  if (!highest || !value) return null;
  if (!VERSION_PATTERN.test(value)) return "1.3처럼 숫자와 점으로 적습니다";
  return compareVersions(value, highest) > 0
    ? null
    : `v${highest}보다 높은 번호여야 합니다`;
}

/** 고를 수 있는 가장 이른 시행일 — 고지 기간을 채우고 앞 버전 시행일보다 뒤. 첫 버전은 내일부터 */
export function earliestEffectiveDate(
  versions: Array<TermsVersionHistoryItem>,
  isUnfavorable: boolean
) {
  const active = activeVersions(versions);
  if (active.length === 0) return addDays(kstToday(), 1);
  const byNotice = addDays(
    kstToday(),
    isUnfavorable ? TERMS_UNFAVORABLE_NOTICE_DAYS : TERMS_NOTICE_DAYS
  );
  const latest = active
    .map((version) => version.effectiveDate)
    .sort()
    .at(-1)!;
  const afterLatest = addDays(latest, 1);
  return afterLatest > byNotice ? afterLatest : byNotice;
}

/** 「2026.12.28 ~ 2027.01.03」 · 「2027.01.04부터」. `versions`는 시행일 최신순 */
export function versionPeriod(
  versions: Array<TermsVersionHistoryItem>,
  index: number
) {
  const { effectiveDate, status } = versions[index];
  if (status === "CANCELED") return `${dotDate(effectiveDate)} 시행 예정이었음`;
  const next = activeVersions(versions.slice(0, index)).at(-1);
  return next && status !== "SCHEDULED"
    ? `${dotDate(effectiveDate)} ~ ${dotDate(addDays(next.effectiveDate, -1))}`
    : `${dotDate(effectiveDate)}부터`;
}
