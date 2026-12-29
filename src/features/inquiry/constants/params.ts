import type { InquiryStatusFilter } from "@/features/inquiry/types/inquiry";

/** 한 번에 이어 받는 줄 수 */
export const INQUIRY_STEP = 20;

/** 서버 답변 상한 */
export const ANSWER_MAX_LENGTH = 2000;
export const BRAND_CHECK_MAX_LENGTH = 1000;

/** 찾기는 두 글자부터(AJ-26) */
export const MIN_KEYWORD_LENGTH = 2;

/** 주소에 두는 값 — `status`가 비면 「답변할 문의」, 찾는 중이면 전체에서 찾는다 */
export const INQUIRY_URL_DEFAULTS = {
  page: 1,
  size: INQUIRY_STEP,
  status: "",
  type: "",
  keyword: "",
  /** 소비자 상세에서 온 링크 — 그 소비자의 문의만 */
  userId: "",
};

export const INQUIRY_TABS: Array<{
  value: InquiryStatusFilter;
  label: string;
}> = [
  { value: "WAITING", label: "답변할 문의" },
  { value: "ANSWERED", label: "답변 완료" },
  { value: "ALL", label: "전체" },
];
