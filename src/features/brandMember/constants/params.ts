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
  sort: "RECENT_JOINED" as MemberListSort,
};

/** 서버가 되는 정렬은 가입 최신순뿐이다(AF-31). 생기면 「처리할 일 먼저」를 기본값으로 바꾼다 */
export const BRAND_SORT_OPTIONS: Array<PanelSelectOption<MemberListSort>> = [
  { value: "TASK_FIRST", label: "처리할 일 먼저 · 준비 중", disabled: true },
  {
    value: "GROUP_BUY_DESC",
    label: "판매 중인 공구 많은 순 · 준비 중",
    disabled: true,
  },
  {
    value: "AMOUNT_DESC",
    label: "미정산액 많은 순 · 준비 중",
    disabled: true,
  },
  {
    value: "LAST_LOGIN_ASC",
    label: "오래 미접속 순 · 준비 중",
    disabled: true,
  },
  { value: "RECENT_JOINED", label: "최근 가입 순" },
  { value: "NAME_ASC", label: "브랜드 이름 순 · 준비 중", disabled: true },
];

/** 할 일 → 처리하는 화면(서버 `target`) */
export const BRAND_CHIP_PATHS = {
  ORDERS: "/order/list",
  CLAIMS: "/order/claim",
  PRODUCT_INQUIRIES: "/support/product-inquiry",
  THREAD: "/monitoring/threads",
  SETTLEMENTS: "/settlement/group-buy",
} as const;

export const INFLUENCER_DETAIL_PATH = "/showroom/list";
export const CHANGE_REQUEST_PATH = "/market/change-requests";
