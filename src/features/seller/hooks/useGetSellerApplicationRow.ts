import { SELLER_REGISTRATION_LIST_QUERY_KEY } from "@/features/seller/constants/queryKey";
import {
  sellerService,
  type SellerRegistrationDetailInfo,
  type SellerRegistrationInfo,
} from "@/features/seller/services/sellerService";
import { useQuery } from "@tanstack/react-query";

/**
 * 담당자 연락처 · 마켓 ID는 상세 응답에 없고 목록 행에만 있다.
 * 왼쪽 목록에 아직 없는 신청(링크로 바로 연 오래된 신청)이면 브랜드명으로 찾아 온다.
 */
export function useGetSellerApplicationRow(
  detail: SellerRegistrationDetailInfo,
  loadedRow: SellerRegistrationInfo | undefined
) {
  const { data } = useQuery({
    queryKey: [
      SELLER_REGISTRATION_LIST_QUERY_KEY,
      "row",
      detail.applicationId,
      detail.marketName,
    ],
    queryFn: () =>
      sellerService.getSellerRegistrationList({
        status: null,
        keyword: detail.marketName,
        page: 1,
        size: 100,
      }),
    select: (list) =>
      list.content.find((row) => row.applicationId === detail.applicationId),
    // 반려한 신청은 담당자 정보를 이미 지웠다
    enabled: !loadedRow && detail.status !== "REJECTED",
  });
  return loadedRow ?? data;
}
