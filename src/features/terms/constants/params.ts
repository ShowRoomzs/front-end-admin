import type { TermsTarget } from "@/features/terms/types/terms";

/** 처음 등록하는 버전 — 서버 `TermsVersionNumber.FIRST_VERSION`. 고르게 하지 않는다 */
export const TERMS_FIRST_VERSION = "1.0";

/** 개정 고지 기간 — 서버 `AdminTermsService.NOTICE_DAYS` · `UNFAVORABLE_NOTICE_DAYS`. 고지일은 등록일(KST)이다 */
export const TERMS_NOTICE_DAYS = 7;
export const TERMS_UNFAVORABLE_NOTICE_DAYS = 30;

/** 개정 사유 글자 수(AJ-8) */
export const TERMS_REASON_MAX = 100;

/** 대상마다 알림이 가는 곳 */
export const TERMS_TARGET_APP: Record<TermsTarget, string> = {
  USER: "소비자 앱",
  BRAND: "파트너센터",
  INFLUENCER: "쇼룸 스튜디오",
  ALL: "소비자 앱, 파트너센터, 쇼룸 스튜디오",
};
