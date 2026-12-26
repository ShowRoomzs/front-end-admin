import { CHANGE_REQUEST_LIST_QUERY_KEY } from "@/features/changeRequest/constants/queryKey";
import {
  changeRequestService,
  type ChangeRequestDetailInfo,
} from "@/features/changeRequest/services/changeRequestService";
import { resolveRequester } from "@/features/changeRequest/utils/requester";
import { useQuery } from "@tanstack/react-query";

/** 같은 브랜드 · 인플루언서의 다른 대기 요청. 상세 응답에 없어(백엔드 요청 AF-23) 대기 목록에서 이름으로 찾아 ID로 가른다 */
export function useGetOtherPendingRequests(detail: ChangeRequestDetailInfo) {
  const requester = resolveRequester(detail);
  const { data } = useQuery({
    queryKey: [
      CHANGE_REQUEST_LIST_QUERY_KEY,
      "same-requester",
      requester.type,
      requester.id,
      requester.name,
    ],
    queryFn: () =>
      changeRequestService.getChangeRequestList({
        status: "PENDING",
        keyword: requester.name,
        requesterType: requester.type,
        page: 1,
        size: 100,
      }),
    enabled: detail.status === "PENDING" && requester.id !== null,
  });
  return (data?.content ?? []).filter(
    (item) =>
      item.requestId !== detail.requestId &&
      resolveRequester(item).id === requester.id
  );
}
