import { HOME_QUERY_KEYS } from "@/features/home/constants/queryKeys";
import { MutationCache, QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    // 무엇이든 처리하고 나면 왼쪽 메뉴 숫자와 홈 할 일을 다시 센다
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [HOME_QUERY_KEYS.BADGES],
      });
      void queryClient.invalidateQueries({ queryKey: [HOME_QUERY_KEYS.HOME] });
    },
  }),
});
