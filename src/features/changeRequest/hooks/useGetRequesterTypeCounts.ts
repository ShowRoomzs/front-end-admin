import { CHANGE_REQUEST_LIST_QUERY_KEY } from "@/features/changeRequest/constants/queryKey";
import {
  changeRequestService,
  type ChangeRequesterType,
} from "@/features/changeRequest/services/changeRequestService";
import type { ReviewTab } from "@/features/review/types";
import { useQuery } from "@tanstack/react-query";

/** 고른 탭 안의 브랜드 · 인플루언서 건수. 상태별 건수에는 나뉘어 오지 않아 목록의 총 건수를 읽는다 */
export function useGetRequesterTypeCounts(tab: ReviewTab, keyword: string) {
  const { data } = useQuery({
    queryKey: [CHANGE_REQUEST_LIST_QUERY_KEY, "requester-counts", tab, keyword],
    queryFn: async () => {
      const count = async (requesterType: ChangeRequesterType) => {
        const list = await changeRequestService.getChangeRequestList({
          status: tab,
          keyword,
          requesterType,
          page: 1,
          size: 1,
        });
        return list.pageInfo.totalResults;
      };
      const [brand, creator] = await Promise.all([
        count("BRAND"),
        count("CREATOR"),
      ]);
      return { BRAND: brand, CREATOR: creator };
    },
  });
  return data;
}
