import type { DialogRadioOption } from "@/common/components/Dialog/DialogRadios";

export const PRODUCT_INQUIRY_STEP = 20;

/** 브랜드가 답할 기한 · 운영자가 삭제 요청을 처리할 기한(AJ-30 · AJ-32) */
export const DUE_BUSINESS_DAYS = 3;

/** 서버 `detail` 상한 */
export const REASON_DETAIL_MAX_LENGTH = 500;

/** 주소에 두는 값 — `status`가 비면 전체 */
export const PRODUCT_INQUIRY_URL_DEFAULTS = {
  page: 1,
  size: PRODUCT_INQUIRY_STEP,
  status: "",
  type: "",
  keyword: "",
  /** 소비자 상세에서 온 링크 — 그 소비자의 문의만 */
  userId: "",
  /** 브랜드 상세에서 온 링크 — 그 브랜드 상품의 문의만 */
  marketId: "",
};

export type ProductInquiryTab = "" | "DELETE_REQUESTED" | "DELETED";

/** 「전체」 탭의 상태 셀렉트. OVERDUE는 서버에 없는 값이라(AJ-30) 화면에서 거른다 */
export type AnswerFilter = "" | "WAITING" | "OVERDUE" | "ANSWERED";

export const ANSWER_FILTERS: Array<{ value: AnswerFilter; label: string }> = [
  { value: "", label: "상태 전체" },
  { value: "WAITING", label: "답변 대기" },
  { value: "OVERDUE", label: "답변 기한 지남" },
  { value: "ANSWERED", label: "답변 완료" },
];

/** 이 사유만 상세 사유가 필수다 */
export const REASON_ETC = "ETC";

/** 삭제 사유 — 브랜드의 요청 사유와 같은 5가지. 「타 브랜드 비교·비방」은 서버가 아직 받지 않는다(AJ-31) */
export const DELETE_REASONS: Array<DialogRadioOption<string>> = [
  { value: "ABUSE", label: "비방·욕설" },
  { value: "PRIVACY_EXPOSURE", label: "개인정보 노출" },
  { value: "ADVERTISEMENT", label: "광고·홍보" },
  {
    value: "BRAND_COMPARISON",
    label: "타 브랜드 비교·비방",
    isUnavailable: true,
  },
  { value: REASON_ETC, label: "기타" },
];

/** 반려 사유 — 요청한 브랜드에 전달된다 */
export const REJECT_REASONS: Array<DialogRadioOption<string>> = [
  { value: "NOT_QUALIFYING", label: "삭제 기준에 해당하지 않음" },
  { value: "INSUFFICIENT_EVIDENCE", label: "근거 부족" },
  { value: "NORMAL_INQUIRY", label: "정상적인 상품 문의" },
  { value: REASON_ETC, label: "기타" },
];

/** 서버 이름은 「광고·홍보성 게시물」처럼 옛말이라 화면 말로 바꾼다. 모르는 값은 서버 이름 그대로 */
export function getReasonLabel(
  options: Array<DialogRadioOption<string>>,
  code: string | null,
  serverName: string | null
) {
  return (
    options.find((option) => option.value === code)?.label ??
    serverName
      ?.replace("광고·홍보성 게시물", "광고·홍보")
      .replace("기타(직접 입력)", "기타")
  );
}
