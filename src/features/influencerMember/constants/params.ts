import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import { MEMBER_LIST_INITIAL_PARAMS } from "@/features/memberShared/constants/params";
import type { MemberListSort } from "@/features/memberShared/types";

export const INFLUENCER_MEMBER_LIST_PATH = "/showroom/list";
export const BRAND_DETAIL_PATH = "/market/list";
export const SETTLEMENT_PATH = "/settlement/group-buy";
export const CONTRACT_PATH = "/contract";
export const GROUP_BUY_PATH = "/group-buy";
export const CHANGE_REQUEST_PATH = "/market/change-requests";
export const GENERAL_POST_PATH = "/monitoring/posts";

export const HOMETAX_URL = "https://www.hometax.go.kr";

export const INFLUENCER_MEMBER_QUERY_KEYS = {
  LIST: "adminInfluencerMemberList",
  DETAIL: "adminInfluencerMemberDetail",
  REASON_OPTIONS: "adminInfluencerReasonOptions",
  OVERVIEW: "adminInfluencerOverview",
  SETTLEMENTS: "adminInfluencerSettlements",
  CONTRACTS: "adminInfluencerContracts",
  CONNECTIONS: "adminInfluencerConnections",
  HISTORIES: "adminInfluencerHistories",
  MEMOS: "adminInfluencerMemos",
} as const;

/** 정산 한 번에 받는 건수(서버 최대 50) — 지급한 리워드 합계를 여기서 더한다 */
export const SETTLEMENT_SIZE = 50;

/** 「지급 전 리워드」 표 아래에 회색으로 보이는 최근 지급 건수 */
export const RECENT_PAID_COUNT = 5;

export const INFLUENCER_LIST_DEFAULTS = {
  ...MEMBER_LIST_INITIAL_PARAMS,
  sort: "RECENT_JOINED" as MemberListSort,
};

/** 서버가 되는 정렬은 가입 최신순뿐이다(AF-40). 생기면 「처리할 일 먼저」를 기본값으로 바꾼다 */
export const INFLUENCER_SORT_OPTIONS: Array<PanelSelectOption<MemberListSort>> =
  [
    { value: "TASK_FIRST", label: "처리할 일 먼저 · 준비 중", disabled: true },
    {
      value: "GROUP_BUY_DESC",
      label: "판매 중인 공구 많은 순 · 준비 중",
      disabled: true,
    },
    {
      value: "AMOUNT_DESC",
      label: "지급 전 리워드 많은 순 · 준비 중",
      disabled: true,
    },
    {
      value: "LAST_LOGIN_ASC",
      label: "오래 미접속 순 · 준비 중",
      disabled: true,
    },
    { value: "RECENT_JOINED", label: "최근 가입 순" },
    { value: "NAME_ASC", label: "쇼룸 이름 순 · 준비 중", disabled: true },
  ];
