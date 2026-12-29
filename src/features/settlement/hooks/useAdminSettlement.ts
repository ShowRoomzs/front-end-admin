import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params";
import { adminSettlementService } from "@/features/settlement/services/adminSettlementService";
import type {
  BrandInvoicePayload,
  RedistributePayload,
  SettlementDetail,
  VerifyPayload,
} from "@/features/settlement/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useGetAdminSettlementDetail(settlementId: number) {
  return useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.DETAIL, settlementId],
    queryFn: () => adminSettlementService.getDetail(settlementId),
    enabled: Number.isInteger(settlementId) && settlementId > 0,
    retry: false,
  });
}

/** 이 정산에서 나간 돈 중 돌려받을 것 — 차감 목록을 정산번호로 찾는다 */
export function useGetSettlementRefunds(detail: SettlementDetail | undefined) {
  return useQuery({
    queryKey: [
      SETTLEMENT_QUERY_KEYS.LIST,
      "REFUNDS_OF",
      detail?.settlementNumber,
    ],
    queryFn: async () => {
      const { content } = await adminSettlementService.getClawbackList({
        tab: "CLAWBACK",
        keyword: detail!.settlementNumber,
        sort: "",
        marketId: "",
        creatorId: "",
        page: 1,
        size: 100,
      });
      return content.filter(
        (row) =>
          row.originSettlementId === detail!.settlementId &&
          row.brandStatus !== "RECALCULATED"
      );
    },
    enabled: detail?.status === "PAID" || detail?.status === "PAYOUT_FAILED",
  });
}

/**
 * 쓰기는 갱신된 상세를 돌려준다 — 상세 캐시를 그 값으로 바꾸고 목록은 다시 읽게 한다.
 * 실패(상태 변경 409 등)면 화면이 최신 상세를 다시 읽도록 `refresh`를 쓴다.
 * 왼쪽 메뉴 숫자는 앱 공통 설정이 처리 뒤마다 다시 읽는다.
 */
function useSettlementCache(settlementId: number) {
  const queryClient = useQueryClient();
  const refreshList = () =>
    queryClient.invalidateQueries({ queryKey: [SETTLEMENT_QUERY_KEYS.LIST] });
  return {
    apply: (detail: SettlementDetail) => {
      queryClient.setQueryData(
        [SETTLEMENT_QUERY_KEYS.DETAIL, settlementId],
        detail
      );
      void refreshList();
    },
    refresh: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: [SETTLEMENT_QUERY_KEYS.DETAIL, settlementId],
        }),
        refreshList(),
      ]),
  };
}

export function useRedistribute(settlementId: number) {
  const cache = useSettlementCache(settlementId);
  const mutation = useMutation({
    mutationFn: (payload: RedistributePayload) =>
      adminSettlementService.redistribute(settlementId, payload),
    onSuccess: cache.apply,
  });
  return { ...mutation, refresh: cache.refresh };
}

export function useVerifyTaxInvoice(settlementId: number) {
  const cache = useSettlementCache(settlementId);
  const mutation = useMutation({
    mutationFn: (payload: VerifyPayload) =>
      adminSettlementService.verifyTaxInvoice(settlementId, payload),
    onSuccess: cache.apply,
  });
  return { ...mutation, refresh: cache.refresh };
}

export function useIssueBrandInvoice(settlementId: number) {
  const cache = useSettlementCache(settlementId);
  const mutation = useMutation({
    mutationFn: (payload: BrandInvoicePayload) =>
      adminSettlementService.issueBrandInvoice(settlementId, payload),
    onSuccess: cache.apply,
  });
  return { ...mutation, refresh: cache.refresh };
}
