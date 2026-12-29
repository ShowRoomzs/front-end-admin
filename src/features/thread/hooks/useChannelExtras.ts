import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { broadcastMock } from "@/features/thread/services/broadcastMock";
import { channelMock } from "@/features/thread/services/channelMock";
import { pairMock, type PairThread } from "@/features/thread/services/pairMock";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/*
  서버 대기 기능(AJ-48 · AJ-50 ~ AJ-56)의 데이터. 배포본에서는 조회하지 않아 늘 비어 있다.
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

/** 찾은 스레드. 검색어가 없으면 부르지 않는다 */
export const usePairSearch = (keyword: string) =>
  useMockQuery(`pairs-${keyword}`, () =>
    keyword ? pairMock.search(keyword) : Promise.resolve([])
  );
export const useRecentPairs = () =>
  useMockQuery("recent-pairs", pairMock.getRecent);
export const usePairMessages = (pair: PairThread) =>
  useMockQuery(`pair-messages-${pair.id}`, () => pairMock.getMessages(pair));
/** 스레드를 본 기록(AJ-48) */
export const useViewLogs = (key: string) =>
  useMockQuery(`logs-${key}`, () => pairMock.getLogs(key));

export function useMockAction<T>() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<T>) => run(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [MOCK] });
    },
  });
}
