import { BRAND_MEMBER_QUERY_KEYS } from "@/features/brandMember/constants/params";
import { adminBrandService } from "@/features/brandMember/services/adminBrandService";
import type {
  AdminBrandDetail,
  AdminBrandHistoryItem,
} from "@/features/brandMember/types";
import { useMemberHistories } from "@/features/memberShared/hooks/useMemberHistories";
import type {
  MemberListParams,
  MemberReleasePayload,
  MemberSuspendPayload,
  MemberWithdrawalRejectPayload,
} from "@/features/memberShared/types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export function useGetBrandMemberList(params: MemberListParams) {
  return useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.LIST, params],
    queryFn: () => adminBrandService.getList(params),
    placeholderData: keepPreviousData,
  });
}

/** 고른 브랜드가 없으면 `null` */
export function useGetBrandMemberDetail(marketId: number | null) {
  return useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.DETAIL, marketId],
    queryFn: () => adminBrandService.getDetail(marketId!),
    enabled: marketId !== null && marketId > 0,
    retry: false,
  });
}

/** 사유 목록은 거의 바뀌지 않지만 정지 모달의 이의 신청 기한 미리보기가 날짜를 따라가 오래 두지 않는다 */
export function useGetBrandReasonOptions() {
  return useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.REASON_OPTIONS],
    queryFn: adminBrandService.getReasonOptions,
    staleTime: 5 * 60 * 1000,
  });
}

/** 처리 이력 — 상세를 받은 뒤 전체를 불러온다 */
export function useBrandHistories(detail: AdminBrandDetail | undefined) {
  return useMemberHistories<AdminBrandHistoryItem>({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.HISTORIES, detail?.marketId],
    fetchPage: async (page, size) => {
      const data = await adminBrandService.getHistories(
        detail!.marketId,
        page,
        size
      );
      return { total: data.pageInfo.totalResults, content: data.content };
    },
    typeOf: (item) => item.type,
    preview: detail?.rail.histories.items,
  });
}

/** 관리자 메모 — 상세에는 최신 1건만 와서 더 있으면 따로 불러온다 */
export function useBrandMemos(detail: AdminBrandDetail | undefined) {
  const { data } = useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.MEMOS, detail?.marketId],
    queryFn: () => adminBrandService.getMemos(detail!.marketId),
    enabled: !!detail && detail.memos.total > detail.memos.items.length,
  });
  // 하나만 남도록 지운 뒤에는 앞서 받은 목록이 옛것이라 상세의 값을 쓴다
  const isListed = !!detail && detail.memos.total > detail.memos.items.length;
  return {
    memos: (isListed && data?.content) || (detail?.memos.items ?? []),
    total: detail?.memos.total ?? 0,
  };
}

/** 연결된 인플루언서 — 연결 중 먼저, 끝난 연결은 아래 */
export function useGetBrandConnectedCreators(
  marketId: number,
  enabled: boolean
) {
  return useQuery({
    queryKey: [BRAND_MEMBER_QUERY_KEYS.CONNECTED_CREATORS, marketId],
    queryFn: () => adminBrandService.getConnectedCreators(marketId),
    enabled,
  });
}

/**
 * 조치 · 메모 — 응답(레일)을 덮어쓰지 않고 상세 · 목록 · 이력 · 메모를 다시 읽는다.
 * 정지 · 승인은 왼쪽 정보(파기 · 지급 정지 · 미정산액)까지 바뀌어 오른쪽 칸만 갈아 끼우면 화면이 어긋난다.
 */
export function useBrandMemberActions(marketId: number) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      [
        BRAND_MEMBER_QUERY_KEYS.DETAIL,
        BRAND_MEMBER_QUERY_KEYS.LIST,
        BRAND_MEMBER_QUERY_KEYS.HISTORIES,
        BRAND_MEMBER_QUERY_KEYS.MEMOS,
        BRAND_MEMBER_QUERY_KEYS.CONNECTED_CREATORS,
      ].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
    );

  const suspend = useMutation({
    mutationFn: (payload: MemberSuspendPayload) =>
      adminBrandService.suspend(marketId, payload),
    onSettled: refresh,
  });
  const release = useMutation({
    mutationFn: (payload: MemberReleasePayload) =>
      adminBrandService.release(marketId, payload),
    onSettled: refresh,
  });
  const approve = useMutation({
    mutationFn: (requestId: number) =>
      adminBrandService.approveWithdrawal(marketId, requestId),
    onSettled: refresh,
  });
  const reject = useMutation({
    mutationFn: (args: {
      requestId: number;
      payload: MemberWithdrawalRejectPayload;
    }) =>
      adminBrandService.rejectWithdrawal(
        marketId,
        args.requestId,
        args.payload
      ),
    onSettled: refresh,
  });
  const createMemo = useMutation({
    mutationFn: (content: string) =>
      adminBrandService.createMemo(marketId, content),
    onSettled: refresh,
  });
  const updateMemo = useMutation({
    mutationFn: (args: { memoId: number; content: string }) =>
      adminBrandService.updateMemo(marketId, args.memoId, args.content),
    onSettled: refresh,
  });
  const deleteMemo = useMutation({
    mutationFn: (memoId: number) =>
      adminBrandService.deleteMemo(marketId, memoId),
    onSettled: refresh,
  });

  return {
    suspend,
    release,
    approve,
    reject,
    createMemo,
    updateMemo,
    deleteMemo,
    refresh,
  };
}
