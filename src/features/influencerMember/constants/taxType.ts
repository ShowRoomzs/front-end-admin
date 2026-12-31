import type { CreatorTaxType } from "@/features/influencerMember/types";

/** 시안 18 — 홈택스에서 조회한 유형 3종 */
export const TAX_TYPE_LABELS: Record<CreatorTaxType, string> = {
  GENERAL: "일반과세자",
  SIMPLIFIED_INVOICE: "간이과세자, 세금계산서 발급 가능",
  SIMPLIFIED_RECEIPT: "간이과세자, 세금계산서 발급 불가",
};

/** 유형을 바꿨을 때 서버가 인플루언서에게 보내는 글 — `InboxMemberNotifier.taxTypeCorrected`와 같다 */
const NOTICE_NAMES: Record<CreatorTaxType, string> = {
  GENERAL: "일반과세자",
  SIMPLIFIED_INVOICE: "간이과세자(세금계산서 발급 가능)",
  SIMPLIFIED_RECEIPT: "간이과세자(세금계산서 발급 불가)",
};
export const taxTypeChangedNotice = (type: CreatorTaxType) =>
  `과세유형을 홈택스에 등록된 내용에 맞춰 「${NOTICE_NAMES[type]}」로 바꿨어요. ${
    type === "SIMPLIFIED_RECEIPT"
      ? "리워드를 받은 뒤 현금영수증을 발급해 주세요."
      : "정산이 확정되면 세금계산서를 발행해 주세요."
  }`;

export const TAX_TYPES = Object.keys(TAX_TYPE_LABELS) as Array<CreatorTaxType>;
