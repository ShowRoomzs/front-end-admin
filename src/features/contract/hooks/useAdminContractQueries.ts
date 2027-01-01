import { CONTRACT_MAX_SIZE } from "@/features/contract/constants/params";
import { ADMIN_CONTRACT_QUERY_KEYS } from "@/features/contract/constants/queryKeys";
import { adminContractService } from "@/features/contract/services/adminContractService";
import type { AdminContractBoardParams } from "@/features/contract/types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export function useGetAdminContractBoard(params: AdminContractBoardParams) {
  return useQuery({
    queryKey: [ADMIN_CONTRACT_QUERY_KEYS.LIST, params],
    queryFn: () => adminContractService.getBoard(params),
    placeholderData: keepPreviousData,
  });
}

/** 처리할 일의 계약 번호 — 처리한 뒤 다음 할 일을 열 때 쓴다 */
export function useContractTaskIds() {
  const { data } = useGetAdminContractBoard({
    group: "TODO",
    keyword: "",
    sort: "RECENT_DESC",
    page: 1,
    size: CONTRACT_MAX_SIZE,
  });
  return data?.rows.content.map((row) => row.contractId) ?? [];
}

export function useGetAdminContractDetail(contractId: number) {
  return useQuery({
    queryKey: [ADMIN_CONTRACT_QUERY_KEYS.DETAIL, contractId],
    queryFn: () => adminContractService.getDetail(contractId),
    enabled: Number.isFinite(contractId) && contractId > 0,
  });
}
