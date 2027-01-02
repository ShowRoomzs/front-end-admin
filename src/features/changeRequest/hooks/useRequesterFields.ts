import { useGetBrandMemberDetail } from "@/features/brandMember/hooks/useBrandMember";
import type {
  ChangeRequestDetailInfo,
  ChangeRequestType,
} from "@/features/changeRequest/services/changeRequestService";
import type { KeptValue } from "@/features/changeRequest/utils/values";
import { useGetInfluencerMemberDetail } from "@/features/influencerMember/hooks/useInfluencerMember";

/** 요청 종류마다 「안 바뀌는 정보」에 회원 상세에서 더하는 항목(시안 05) */
const FIELDS: Partial<Record<ChangeRequestType, Array<string>>> = {
  SETTLEMENT_ACCOUNT: ["사업자 구분", "상호", "대표자명", "사업자등록번호"],
  TO_BUSINESS: ["이름", "정산 계좌"],
  TO_INDIVIDUAL: ["사업자등록번호", "정산 계좌"],
  CREATOR_TAX_TYPE: ["사업자 여부", "사업자등록번호", "정산 계좌"],
  CREATOR_ACCOUNT: ["사업자 여부"],
};

/** 요청 상세가 주지 않는 회원의 지금 값 — 회원 상세에서 읽는다. 값이 없는 항목은 뺀다 */
export function useRequesterFields(
  detail: ChangeRequestDetailInfo
): Array<KeptValue> {
  const { type, id } = detail.requester;
  const labels = FIELDS[detail.type];
  const memberId = labels ? id : null;
  const { data: brand } = useGetBrandMemberDetail(
    type === "BRAND" ? memberId : null
  );
  const { data: creator } = useGetInfluencerMemberDetail(
    type === "CREATOR" ? memberId : null
  );

  const values: Record<string, string | null | undefined> = {};
  if (brand) {
    const { businessInfo } = brand;
    values["사업자 구분"] = businessInfo.businessType;
    values["상호"] = businessInfo.companyName;
    values["대표자명"] = businessInfo.representativeName;
    values["사업자등록번호"] = businessInfo.businessRegistrationNumber;
  }
  if (creator) {
    const { identity, business, settlementAccount: account } = creator;
    values["이름"] = identity.name;
    values["사업자 여부"] =
      business.businessType &&
      (business.businessType === "BUSINESS" ? "개인사업자" : "비사업자");
    values["사업자등록번호"] = business.businessRegistrationNumber;
    values["정산 계좌"] =
      account.accountNumber &&
      [account.bankName, account.accountNumber].filter(Boolean).join(" ");
  }
  return (labels ?? []).flatMap((label) => {
    const value = values[label];
    return value ? [{ label, value }] : [];
  });
}
