import { orderService } from "@/features/order/services/orderService";

export const MIN_KEYWORD_LENGTH = 2;

/**
 * 기간 · 조건 없이 전체에서 찾는다. 서버의 전체 검색(주문번호 · 하위주문번호 · 받는 사람 · 브랜드 · 송장번호)은
 * PG 거래번호를 보지 않아, 하나도 없을 때만 PG 거래번호로 한 번 더 찾는다.
 */
export async function searchOrders(
  keyword: string,
  page: number,
  size: number
) {
  const query = {
    tab: "ALL",
    keyword,
    sort: "PAID_DESC",
    page,
    size,
  } as const;
  const found = await orderService.getList({ ...query, searchType: "ALL" });
  if (found.pageInfo.totalResults > 0) return found;
  return orderService.getList({ ...query, searchType: "PG_TX_ID" });
}
