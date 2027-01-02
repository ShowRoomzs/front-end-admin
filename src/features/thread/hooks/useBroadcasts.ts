import { getApiError } from "@/common/utils/apiError";
import toast from "@/common/lib/toast";
import type {
  BroadcastAttachment,
  BroadcastItem,
  BroadcastSendRequest,
} from "@/features/thread/broadcastTypes";
import { ADMIN_THREAD_QUERY_KEYS } from "@/features/thread/constants/queryKeys";
import { uploadBroadcastFile } from "@/features/thread/services/attachmentUploader";
import { broadcastService } from "@/features/thread/services/broadcastService";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";

const PAGE_SIZE = 20;
const SEARCH_PAGE_SIZE = 100;
const { BROADCASTS, BROADCAST, CANDIDATES } = ADMIN_THREAD_QUERY_KEYS;

/** 보낸 메시지. 서버에 찾기가 없어 찾을 때는 목록을 모두 받아 제목에서 찾는다 */
export function useBroadcasts(keyword: string) {
  const isSearch = keyword !== "";
  const query = useInfiniteQuery({
    queryKey: [BROADCASTS, isSearch],
    queryFn: async ({ pageParam }) => {
      if (!isSearch) {
        return broadcastService.getList({ page: pageParam, size: PAGE_SIZE });
      }
      const load = (page: number) =>
        broadcastService.getList({ page, size: SEARCH_PAGE_SIZE });
      const first = await load(1);
      const content = [...first.content];
      for (let page = 2; page <= first.pageInfo.totalPages; page += 1) {
        content.push(...(await load(page)).content);
      }
      return { ...first, content };
    },
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      !isSearch && last.pageInfo.hasNext ? pages.length + 1 : undefined,
    placeholderData: keepPreviousData,
  });

  const { data, fetchNextPage } = query;
  const items = useMemo(() => {
    // 이어 받는 사이 새로 보내면 같은 줄이 두 번 올 수 있다
    const unique = new Map<number, BroadcastItem>();
    data?.pages.forEach((page) =>
      page.content.forEach((item) => unique.set(item.broadcastId, item))
    );
    return [...unique.values()].filter((item) => item.title.includes(keyword));
  }, [data, keyword]);
  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);

  return {
    items,
    isLoading: query.isPending || query.isPlaceholderData,
    isError: query.isError && !data,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore,
  };
}

/** 열 때마다 개인정보 접근 기록이 남아 창을 오갈 때는 다시 읽지 않는다 */
export function useBroadcastDetail(broadcastId: number) {
  return useQuery({
    queryKey: [BROADCAST, broadcastId],
    queryFn: () => broadcastService.getDetail(broadcastId),
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useBroadcastCandidates(enabled: boolean) {
  return useQuery({
    queryKey: [CANDIDATES],
    queryFn: broadcastService.getCandidates,
    enabled,
  });
}

type SendInput = Omit<BroadcastSendRequest, "attachmentIds"> & {
  files: Array<File>;
};

/**
 * 파일을 올린 뒤 보낸다. 올린 파일은 기억해 두어 다시 보낼 때 또 올리지 않는다.
 * `onSent`는 그새 다른 화면으로 옮겼어도 불린다 — 보낸 글이 「쓰는 중」에 남지 않게.
 */
export function useSendBroadcast(onSent: (item: BroadcastItem) => void) {
  const queryClient = useQueryClient();
  const uploaded = useRef(new WeakMap<File, BroadcastAttachment>());

  return useMutation({
    mutationFn: async ({ files, ...request }: SendInput) => {
      const attachments = await toast.promise(
        Promise.all(
          files.map(async (file) => {
            const done = uploaded.current.get(file);
            if (done) return done;
            const attachment = await uploadBroadcastFile(file);
            uploaded.current.set(file, attachment);
            return attachment;
          })
        ),
        { loading: `파일 ${files.length}개를 올리고 있습니다.` }
      );
      return broadcastService.send({
        ...request,
        attachmentIds: attachments.map((item) => item.attachmentId),
      });
    },
    onSuccess: onSent,
    onError: (error, { files }) => {
      // 서버가 첨부를 받지 않았으면 다음에는 새로 올린다
      if (getApiError(error).code?.startsWith("ATTACHMENT_")) {
        files.forEach((file) => uploaded.current.delete(file));
      }
    },
    // 답을 못 받았어도 보내졌을 수 있다
    onSettled: () =>
      void queryClient.invalidateQueries({ queryKey: [BROADCASTS] }),
  });
}
