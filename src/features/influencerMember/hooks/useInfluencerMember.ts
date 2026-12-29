import {
  INFLUENCER_MEMBER_QUERY_KEYS,
  SETTLEMENT_SIZE,
} from "@/features/influencerMember/constants/params";
import { adminCreatorService } from "@/features/influencerMember/services/adminCreatorService";
import type {
  AdminCreatorDetail,
  AdminCreatorHistoryItem,
  CreatorPrivacyAccessReason,
} from "@/features/influencerMember/types";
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

const K = INFLUENCER_MEMBER_QUERY_KEYS;

export function useGetInfluencerMemberList(params: MemberListParams) {
  return useQuery({
    queryKey: [K.LIST, params],
    queryFn: () => adminCreatorService.getList(params),
    placeholderData: keepPreviousData,
  });
}

/** 고른 인플루언서가 없으면 `null` */
export function useGetInfluencerMemberDetail(creatorId: number | null) {
  return useQuery({
    queryKey: [K.DETAIL, creatorId],
    queryFn: () => adminCreatorService.getDetail(creatorId!),
    enabled: creatorId !== null && creatorId > 0,
    retry: false,
  });
}

export function useGetInfluencerReasonOptions() {
  return useQuery({
    queryKey: [K.REASON_OPTIONS],
    queryFn: adminCreatorService.getReasonOptions,
    staleTime: 5 * 60 * 1000,
  });
}

/** 공구 · 연결 · 리워드 숫자와 쇼룸 활동 */
export function useInfluencerOverview(creatorId: number) {
  return useQuery({
    queryKey: [K.OVERVIEW, creatorId],
    queryFn: () => adminCreatorService.getOverview(creatorId),
    // 상세가 이 숫자를 기다린다 — 못 받으면 바로 「–」로 연다
    retry: false,
  });
}

export function useInfluencerSettlements(creatorId: number, enabled = true) {
  return useQuery({
    queryKey: [K.SETTLEMENTS, creatorId],
    queryFn: () =>
      adminCreatorService.getSettlements(creatorId, SETTLEMENT_SIZE),
    enabled,
  });
}

export function useInfluencerContracts(creatorId: number) {
  return useQuery({
    queryKey: [K.CONTRACTS, creatorId],
    queryFn: () => adminCreatorService.getContracts(creatorId),
  });
}

export function useInfluencerConnections(creatorId: number, enabled: boolean) {
  return useQuery({
    queryKey: [K.CONNECTIONS, creatorId],
    queryFn: () => adminCreatorService.getConnections(creatorId),
    enabled,
  });
}

export function useInfluencerMemos(creatorId: number) {
  return useQuery({
    queryKey: [K.MEMOS, creatorId],
    queryFn: () => adminCreatorService.getMemos(creatorId),
  });
}

/** 처리 이력 — 상세를 받은 뒤 전체를 불러온다 */
export function useInfluencerHistories(detail: AdminCreatorDetail) {
  return useMemberHistories<AdminCreatorHistoryItem>({
    queryKey: [K.HISTORIES, detail.creatorId],
    fetchPage: (page, size) =>
      adminCreatorService.getHistories(detail.creatorId, page, size),
    typeOf: (item) => item.eventType,
    preview: detail.rail.recentHistories,
  });
}

/** 조치 · 메모 · 마스킹 — 끝나면 관련 조회를 다시 읽는다(응답 상세는 바로 반영) */
export function useInfluencerMemberActions(creatorId: number) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      Object.values(K)
        .filter((key) => key !== K.REASON_OPTIONS)
        .map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
    );
  const applyDetail = (detail: AdminCreatorDetail) =>
    queryClient.setQueryData([K.DETAIL, creatorId], detail);

  const suspend = useMutation({
    mutationFn: (payload: MemberSuspendPayload) =>
      adminCreatorService.suspend(creatorId, payload),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const release = useMutation({
    mutationFn: (payload: MemberReleasePayload) =>
      adminCreatorService.release(creatorId, payload),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const approve = useMutation({
    mutationFn: (requestId: number) =>
      adminCreatorService.approveWithdrawal(creatorId, requestId),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const reject = useMutation({
    mutationFn: (args: {
      requestId: number;
      payload: MemberWithdrawalRejectPayload;
    }) =>
      adminCreatorService.rejectWithdrawal(
        creatorId,
        args.requestId,
        args.payload
      ),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const verifyTaxType = useMutation({
    mutationFn: () => adminCreatorService.verifyTaxType(creatorId),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const rejectTaxType = useMutation({
    mutationFn: (note: string) =>
      adminCreatorService.rejectTaxType(creatorId, note),
    onSuccess: applyDetail,
    onSettled: refresh,
  });
  const unmask = useMutation({
    mutationFn: (reason: CreatorPrivacyAccessReason) =>
      adminCreatorService.unmask(creatorId, reason),
    onSuccess: applyDetail,
    onSettled: () => queryClient.invalidateQueries({ queryKey: [K.HISTORIES] }),
  });
  const lock = useMutation({
    mutationFn: () => adminCreatorService.lock(creatorId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: [K.DETAIL, creatorId] }),
  });
  const createMemo = useMutation({
    mutationFn: (content: string) =>
      adminCreatorService.createMemo(creatorId, content),
    onSettled: refresh,
  });
  const updateMemo = useMutation({
    mutationFn: (args: { memoId: number; content: string }) =>
      adminCreatorService.updateMemo(creatorId, args.memoId, args.content),
    onSettled: refresh,
  });
  const deleteMemo = useMutation({
    mutationFn: (memoId: number) =>
      adminCreatorService.deleteMemo(creatorId, memoId),
    onSettled: refresh,
  });

  return {
    suspend,
    release,
    approve,
    reject,
    verifyTaxType,
    rejectTaxType,
    unmask,
    lock,
    createMemo,
    updateMemo,
    deleteMemo,
  };
}
