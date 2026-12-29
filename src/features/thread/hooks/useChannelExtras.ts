import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { broadcastMock } from "@/features/thread/services/broadcastMock";
import { channelMock } from "@/features/thread/services/channelMock";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/*
  서버 대기 기능(AJ-50 ~ AJ-55)의 데이터. 배포본에서는 조회하지 않아 늘 비어 있다.
*/

const { MOCK } = ADMIN_THREAD_QUERY_KEYS;

function useMockQuery<T>(name: string, queryFn: () => Promise<T>) {
  return useQuery({
    queryKey: [MOCK, name],
    queryFn,
    enabled: DEV_MOCK_ENABLED,
  }).data;
}

export const useChannelExtras = () =>
  useMockQuery("extras", channelMock.getExtras);
export const useQuickReplies = () =>
  useMockQuery("quick-replies", channelMock.getQuickReplies);
export const useChannelWorks = () =>
  useMockQuery("works", channelMock.getWorks);
export const useBroadcasts = () =>
  useMockQuery("broadcasts", broadcastMock.getList);
export const useBroadcastRecipients = () =>
  useMockQuery("recipients", broadcastMock.getRecipients);

export function useMockAction<T>() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<T>) => run(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [MOCK] });
    },
  });
}
