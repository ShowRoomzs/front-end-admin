import {
  memberRelatedService,
  type MemberKey,
} from "@/features/memberShared/services/memberRelatedService";
import { useQuery } from "@tanstack/react-query";

/** 회원이 아직 정해지지 않았으면 `null` — 부르지 않는다 */
export function useMemberGroupBuys(member: MemberKey | null) {
  return useQuery({
    queryKey: ["memberSellingGroupBuys", member],
    queryFn: () => memberRelatedService.getSellingGroupBuys(member!),
    enabled: member !== null,
  });
}

export function useBrandOpenContracts(brandName: string | null) {
  return useQuery({
    queryKey: ["memberOpenContracts", brandName],
    queryFn: () => memberRelatedService.getOpenContracts(brandName!),
    enabled: brandName !== null,
  });
}

export function useMemberSettlements(
  member: Pick<MemberKey, "side" | "id"> | null
) {
  return useQuery({
    queryKey: ["memberSettlements", member?.side, member?.id],
    queryFn: () => memberRelatedService.getSettlements(member!),
    enabled: member !== null,
  });
}
