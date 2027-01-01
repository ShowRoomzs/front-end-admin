import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import { MEMBER_LIST_INITIAL_PARAMS } from "@/features/memberShared/constants/params";
import type { MemberListSort } from "@/features/memberShared/types";

export const BRAND_MEMBER_LIST_PATH = "/market/list";

export const BRAND_MEMBER_QUERY_KEYS = {
  LIST: "adminBrandMemberList",
  DETAIL: "adminBrandMemberDetail",
  REASON_OPTIONS: "adminBrandReasonOptions",
  HISTORIES: "adminBrandHistories",
  MEMOS: "adminBrandMemos",
  CONNECTED_CREATORS: "adminBrandConnectedCreators",
} as const;

export const BRAND_LIST_DEFAULTS = {
  ...MEMBER_LIST_INITIAL_PARAMS,
  sort: "TODO_FIRST" as MemberListSort,
};

export const BRAND_SORT_OPTIONS: Array<PanelSelectOption<MemberListSort>> = [
  { value: "TODO_FIRST", label: "처리할 일 먼저" },
  { value: "ACTIVE_GROUP_BUYS", label: "판매 중인 공구 많은 순" },
  { value: "UNSETTLED_AMOUNT", label: "미정산액 많은 순" },
  { value: "LEAST_RECENT_LOGIN", label: "오래 미접속 순" },
  { value: "RECENT_JOINED", label: "최근 가입 순" },
  { value: "NAME", label: "브랜드 이름 순" },
];

export const SETTLEMENT_PATH = "/settlement/group-buy";
export const INFLUENCER_DETAIL_PATH = "/showroom/list";
