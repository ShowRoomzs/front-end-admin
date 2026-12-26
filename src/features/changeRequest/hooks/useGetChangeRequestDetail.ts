import { CHANGE_REQUEST_DETAIL_QUERY_KEY } from "@/features/changeRequest/constants/queryKey";
import { changeRequestService } from "@/features/changeRequest/services/changeRequestService";
import { useQuery } from "@tanstack/react-query";

export function useGetChangeRequestDetail(requestId: number | null) {
  return useQuery({
    queryKey: [CHANGE_REQUEST_DETAIL_QUERY_KEY, requestId],
    queryFn: () => changeRequestService.getChangeRequestDetail(requestId!),
    enabled: requestId !== null,
  });
}
