import { orderService } from "@/features/order/services/orderService";

export const MIN_KEYWORD_LENGTH = 2;

/** 기간 · 조건 없이 전체에서 찾는다 — 주문번호 · 받는 사람 · 연락처 뒤 4자리 · 송장번호 · PG 거래번호 */
export function searchOrders(keyword: string, page: number, size: number) {
  return orderService.getList({
    tab: "ALL",
    q: keyword,
    sort: "PAID_DESC",
    page,
    size,
  });
}
