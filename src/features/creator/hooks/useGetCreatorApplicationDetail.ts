import { CREATOR_APPLICATION_DETAIL_QUERY_KEY } from "@/features/creator/constants/queryKey";
import { creatorService } from "@/features/creator/services/creatorService";
import { useQuery } from "@tanstack/react-query";

export function useGetCreatorApplicationDetail(applicationId: number | null) {
  return useQuery({
    queryKey: [CREATOR_APPLICATION_DETAIL_QUERY_KEY, applicationId],
    queryFn: () => creatorService.getCreatorApplicationDetail(applicationId!),
    enabled: applicationId !== null,
  });
}
