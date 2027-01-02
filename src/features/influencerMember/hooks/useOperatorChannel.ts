import { INFLUENCER_MEMBER_QUERY_KEYS } from "@/features/influencerMember/constants/params";
import { adminThreadService } from "@/features/thread/services/adminThreadService";
import { useQuery } from "@tanstack/react-query";

/** 운영팀 채널의 마지막 메시지 — 인플루언서 상세에는 번호만 있어 채널 목록에서 찾는다(읽음으로 바뀌지 않는다) */
export function useOperatorChannel(
  threadId: number | null,
  showroomName: string | null
) {
  const { data } = useQuery({
    queryKey: [
      INFLUENCER_MEMBER_QUERY_KEYS.DETAIL,
      "operatorChannel",
      threadId,
      showroomName,
    ],
    queryFn: () =>
      adminThreadService.getList({
        tab: "INFLUENCER",
        keyword: showroomName ?? undefined,
        page: 1,
        size: 20,
      }),
    enabled: threadId !== null && !!showroomName,
  });
  return data?.content.find((row) => row.threadId === threadId);
}
