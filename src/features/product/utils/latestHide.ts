import { PRODUCT_HIDE_REASONS } from "@/features/product/constants/params";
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

const reasonLabel = (type: ProductHideReasonType) =>
  PRODUCT_HIDE_REASONS.find((reason) => reason.value === type)?.label ?? type;

/**
 * 마지막으로 미진열한 기록. 서버는 `latestHideInfo`를 미진열(HIDDEN)일 때만 주므로
 * 재검토 대기 · 미진열(요청)은 처리 이력(최신순)에서 찾는다.
 */
export function latestHide(detail: AdminProductDetail): HideSummary | null {
  const info = detail.latestHideInfo;
  if (info) {
    return {
      reasonType: info.hideReasonType,
      reason: info.hideReasonDescription ?? reasonLabel(info.hideReasonType),
      detail: info.hideDetail,
      at: info.hiddenAt,
      actor: info.processorName,
    };
  }

  const isRequest = detail.displayStatus === "HIDE_REQUEST";
  const item = detail.processingHistory?.find(
    (history) =>
      history.historyType === (isRequest ? "HIDE_REQUESTED" : "HIDDEN")
  );
  if (!item) return null;
  return {
    reasonType: item.hideReason?.reasonType ?? null,
    reason:
      item.hideReason?.reasonDescription ??
      (isRequest ? reasonLabel("BRAND_REQUEST") : null),
    detail: item.hideReason?.detail ?? null,
    at: item.createdAt,
    actor: item.processorName ?? (isRequest ? detail.marketName : null),
  };
}
