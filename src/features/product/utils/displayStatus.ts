import { PRODUCT_DISPLAY_STATUS } from "@/features/product/constants/params";
import type { ProductDisplayStatus } from "@/features/product/services/productService";

/** 진열 상태 글자 — 브랜드가 삭제한 상품은 서버 상태(미진열) 대신 「삭제됨」 */
export function displayStatusText(
  status: ProductDisplayStatus,
  deletedAt: string | null
) {
  return deletedAt ? "삭제됨" : PRODUCT_DISPLAY_STATUS[status];
}
