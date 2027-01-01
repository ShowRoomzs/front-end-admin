import { CHANGE_REQUEST_LIST_QUERY_KEY } from "@/features/changeRequest/constants/queryKey";
import { changeRequestService } from "@/features/changeRequest/services/changeRequestService";
import type { ReviewTab } from "@/features/review/types";
import { useQuery } from "@tanstack/react-query";

/** 고른 탭 안의 브랜드 · 인플루언서 건수. 나눠 보는 중에도 둘 다 오도록 거르지 않고 묻는다 */
export function useGetRequesterTypeCounts(tab: ReviewTab, keyword: string) {
  const { data } = useQuery({
    queryKey: [CHANGE_REQUEST_LIST_QUERY_KEY, "requester-counts", tab, keyword],
    queryFn: async () => {
      const { requesterCounts } =
        await changeRequestService.getChangeRequestList({
          status: tab,
          keyword,
          page: 1,
          size: 1,
        });
      return {
        BRAND: requesterCounts.brand,
        CREATOR: requesterCounts.creator,
      };
    },
  });
  return data;
}
