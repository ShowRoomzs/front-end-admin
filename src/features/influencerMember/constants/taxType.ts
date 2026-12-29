import type { CreatorTaxType } from "@/features/influencerMember/types";

/** 시안 18 — 홈택스에서 조회한 유형 3종 */
export const TAX_TYPE_LABELS: Record<CreatorTaxType, string> = {
  GENERAL: "일반과세자",
  SIMPLIFIED_INVOICE: "간이과세자, 세금계산서 발급 가능",
  SIMPLIFIED_RECEIPT: "간이과세자, 세금계산서 발급 불가",
};

export const TAX_TYPES = Object.keys(TAX_TYPE_LABELS) as Array<CreatorTaxType>;
