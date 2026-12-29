import type {
  ChangeRequesterType,
  ChangeRequestType,
} from "@/features/changeRequest/services/changeRequestService";

/** 요청 이름 — 브랜드 파트너센터 · 쇼룸 스튜디오에서 부르는 이름과 같다(시안 05) */
export const CHANGE_REQUEST_TYPE_LABELS: Record<ChangeRequestType, string> = {
  BUSINESS_INFO: "사업자 정보 변경",
  SETTLEMENT_ACCOUNT: "정산 계좌 변경",
  TO_BUSINESS: "개인사업자로 변경",
  TO_INDIVIDUAL: "비사업자로 변경",
  CREATOR_ACCOUNT: "정산 계좌 변경",
  CREATOR_TAX_TYPE: "과세유형 변경",
};

export const CHANGE_REQUESTER_LABELS: Record<ChangeRequesterType, string> = {
  BRAND: "브랜드",
  CREATOR: "인플루언서",
};

/** [브랜드 상세] · [인플루언서 상세]가 여는 회원 관리 상세 — `/<목록>/:id` */
export const CHANGE_REQUESTER_DETAIL_PATHS: Record<
  ChangeRequesterType,
  string
> = {
  BRAND: "/market/list",
  CREATOR: "/showroom/list",
};

/**
 * 서버가 주지만 그 요청에는 맞지 않는 반려 사유(백엔드 요청 AF-23). 고를 수 없게만 하고,
 * 서버가 목록을 고치면 여기 있는 코드가 오지 않아 그대로 지울 수 있다.
 */
export const HIDDEN_REJECT_REASONS: Partial<
  Record<ChangeRequestType, ReadonlyArray<string>>
> = {
  TO_BUSINESS: ["CLOSURE_NOT_CONFIRMED"],
  TO_INDIVIDUAL: [
    "LICENSE_UNREADABLE",
    "LICENSE_OWNER_NAME_MISMATCH",
    "BUSINESS_NUMBER_MISMATCH",
    "BUSINESS_SUSPENDED_OR_CLOSED",
  ],
  CREATOR_TAX_TYPE: ["LICENSE_UNREADABLE"],
};

export const HOMETAX_URL = "https://hometax.go.kr";
