import { CONTRACT_SUMMARY_POLL_INTERVAL } from "@/features/contract/constants/params";
import { ADMIN_CONTRACT_QUERY_KEYS } from "@/features/contract/constants/queryKeys";
import { adminContractService } from "@/features/contract/services/adminContractService";
import type { AdminContractListParams } from "@/features/contract/types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export function useGetAdminContractList(
  params: AdminContractListParams,
  isEnabled: boolean
) {
  return useQuery({
    queryKey: [ADMIN_CONTRACT_QUERY_KEYS.LIST, params],
    queryFn: () => adminContractService.getList(params),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}

export function useGetAdminContractSummary() {
  return useQuery({
    queryKey: [ADMIN_CONTRACT_QUERY_KEYS.SUMMARY],
    queryFn: adminContractService.getSummary,
    refetchInterval: CONTRACT_SUMMARY_POLL_INTERVAL,
    staleTime: 10_000,
  });
}

export function useGetAdminContractDetail(contractId: number) {
  return useQuery({
    queryKey: [ADMIN_CONTRACT_QUERY_KEYS.DETAIL, contractId],
    queryFn: () => adminContractService.getDetail(contractId),
    enabled: Number.isFinite(contractId) && contractId > 0,
  });
}
