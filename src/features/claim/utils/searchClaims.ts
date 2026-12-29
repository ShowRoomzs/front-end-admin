import { adminClaimService } from "@/features/claim/services/adminClaimService";
import { claimFrom } from "@/features/claim/utils/params";

/**
 * 전체에서 찾는다 — 서버가 검색어를 셋(접수·주문번호 정확 일치 / 소비자 이름 / 브랜드 이름)으로 나눠 받고
 * 함께 보내면 모두 맞는 것만 주므로, 없으면 다음 것으로 찾는다.
 */
export async function searchClaims(
  keyword: string,
  page: number,
  size: number
) {
  const query = {
    tab: "ALL",
    from: claimFrom(),
    sort: "REQUESTED_DESC",
    page,
    size,
  } as const;
  const byNumber = await adminClaimService.getList({
    ...query,
    keyword: keyword.toUpperCase(),
  });
  if (byNumber.pageInfo.totalResults > 0) return byNumber;
  const byConsumer = await adminClaimService.getList({
    ...query,
    consumerName: keyword,
  });
  if (byConsumer.pageInfo.totalResults > 0) return byConsumer;
  return adminClaimService.getList({ ...query, marketName: keyword });
}
