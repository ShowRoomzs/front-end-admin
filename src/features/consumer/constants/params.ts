import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import type {
  ConsumerListParams,
  ConsumerProvider,
  ConsumerSort,
} from "@/features/consumer/types/consumer";

export const CONSUMER_LIST_DEFAULTS: ConsumerListParams = {
  tab: "ALL",
  keyword: "",
  sort: "TODO_FIRST",
  page: 1,
  size: 20,
};

export const CONSUMER_SORT_OPTIONS: Array<PanelSelectOption<ConsumerSort>> = [
  { value: "TODO_FIRST", label: "처리할 일 먼저" },
  { value: "ORDER_COUNT_DESC", label: "누적 주문 많은 순" },
  { value: "CLAIM_COUNT_DESC", label: "반품·교환 많은 순" },
  { value: "RECENT_ORDER", label: "최근 주문 순" },
  { value: "RECENT_JOINED", label: "최근 가입 순" },
];

export const CONSUMER_PROVIDER_LABELS: Record<ConsumerProvider, string> = {
  KAKAO: "카카오",
  NAVER: "네이버",
  APPLE: "Apple",
  GOOGLE: "Google",
  FACEBOOK: "Facebook",
  LOCAL: "이메일",
};
