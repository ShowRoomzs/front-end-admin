import { NOTICE_KEYS } from "@/features/notice/constants/params";
import { noticeService } from "@/features/notice/services/noticeService";
import type {
  NoticeFormRequest,
  NoticeListItem,
} from "@/features/notice/types/notice";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

export interface NoticeGroup {
  title: string;
  notices: Array<NoticeListItem>;
}

/**
 * 소비자 앱 차례대로 — 중요 · 일반 · 게시 종료, 그 안에서 등록 최신순.
 * 본문은 목록에 없어 제목 · 본문 검색은 서버가 한다.
 */
export function useNoticeGroups(keyword: string) {
  const list = useQuery({
    queryKey: NOTICE_KEYS.LIST,
    queryFn: () => noticeService.getAllNotices(),
  });
  const search = useQuery({
    queryKey: [...NOTICE_KEYS.SEARCH, keyword],
    queryFn: () => noticeService.getAllNotices(keyword),
    enabled: keyword !== "",
  });
  const query = keyword ? search : list;

  const groups = useMemo<Array<NoticeGroup>>(() => {
    const notices = [...(query.data ?? [])].sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) || b.noticeId - a.noticeId
    );
    const isEnded = (notice: NoticeListItem) => notice.status === "ENDED";
    return [
      {
        title: "중요",
        notices: notices.filter((item) => !isEnded(item) && item.pinned),
      },
      {
        title: "일반",
        notices: notices.filter((item) => !isEnded(item) && !item.pinned),
      },
      { title: "게시 종료", notices: notices.filter(isEnded) },
    ].filter((group) => group.notices.length > 0);
  }, [query.data]);

  return { ...query, groups };
}

export function useNotice(noticeId: number | null) {
  return useQuery({
    queryKey: [...NOTICE_KEYS.DETAIL, noticeId],
    queryFn: () => noticeService.getNotice(noticeId as number),
    enabled: noticeId !== null,
    retry: false,
  });
}

function useInvalidateNotices() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: NOTICE_KEYS.LIST }),
      queryClient.invalidateQueries({ queryKey: NOTICE_KEYS.SEARCH }),
      queryClient.invalidateQueries({ queryKey: NOTICE_KEYS.DETAIL }),
    ]);
}

/** 등록(`noticeId` 없음) · 수정. 새 목록까지 받은 뒤 끝난다 */
export function useSaveNotice() {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: async (input: {
      noticeId: number | null;
      body: NoticeFormRequest;
    }) => {
      const { noticeId, body } = input;
      if (noticeId === null) await noticeService.createNotice(body);
      else await noticeService.updateNotice(noticeId, body);
    },
    onSuccess: invalidate,
  });
}

/** 게시 종료 · 다시 게시. 다른 운영자가 먼저 바꿨을 수 있어 실패해도 다시 받는다 */
export function useToggleNotice() {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: (input: { noticeId: number; isEnding: boolean }) =>
      input.isEnding
        ? noticeService.endNotice(input.noticeId)
        : noticeService.publishNotice(input.noticeId),
    onSettled: invalidate,
  });
}
