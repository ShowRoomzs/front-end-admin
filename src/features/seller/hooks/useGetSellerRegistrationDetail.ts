import { SELLER_REGISTRATION_DETAIL_QUERY_KEY } from "@/features/seller/constants/queryKey";
import { sellerService } from "@/features/seller/services/sellerService";
import { useQuery } from "@tanstack/react-query";

export function useGetSellerRegistrationDetail(applicationId: number | null) {
  return useQuery({
    queryKey: [SELLER_REGISTRATION_DETAIL_QUERY_KEY, applicationId],
    queryFn: () => sellerService.getSellerRegistrationDetail(applicationId!),
    enabled: applicationId !== null,
  });
}
