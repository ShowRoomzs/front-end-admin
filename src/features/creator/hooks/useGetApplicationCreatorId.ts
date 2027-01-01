import type { CreatorApplicationDetailInfo } from "@/features/creator/services/creatorService";
import { adminCreatorService } from "@/features/influencerMember/services/adminCreatorService";
import { MEMBER_LIST_INITIAL_PARAMS } from "@/features/memberShared/constants/params";
import { useQuery } from "@tanstack/react-query";

/**
 * 승인한 신청의 회원 ID. 신청 응답에 없어서 업무 이메일이 똑같은 회원이 한 명일 때만 쓴다
 * (그 뒤 이메일을 바꾼 회원은 찾지 못한다).
 */
export function useGetApplicationCreatorId(
  detail: CreatorApplicationDetailInfo
) {
  const email = detail.businessEmail;
  const { data } = useQuery({
    queryKey: ["creator-application-member", detail.applicationId, email],
    queryFn: () =>
      adminCreatorService.getList({
        ...MEMBER_LIST_INITIAL_PARAMS,
        keyword: email!,
      }),
    select: (list) => {
      const members = list.content.filter((row) => row.businessEmail === email);
      return members.length === 1 ? members[0].creatorId : undefined;
    },
    enabled: detail.status === "APPROVED" && !!email,
  });
  return data;
}
