import type {
  AdminProductDetail,
  ProductHideReasonType,
} from "@/features/product/services/productService";

export interface HideSummary {
  reasonType: ProductHideReasonType | null;
  reason: string | null;
  detail: string | null;
  at: string | null;
  actor: string | null;
}

/** 마지막으로 미진열한 기록. 브랜드가 내린 것(미진열 요청)은 처리한 사람 대신 브랜드명을 적는다 */
export function latestHide(detail: AdminProductDetail): HideSummary | null {
  const info = detail.latestHideInfo;
  if (!info) return null;
  return {
    reasonType: info.hideReasonType,
    reason: info.hideReasonDescription,
    detail: info.hideDetail,
    at: info.hiddenAt,
    actor:
      info.processorName ??
      (detail.displayStatus === "HIDE_REQUEST" ? detail.marketName : null),
  };
}
