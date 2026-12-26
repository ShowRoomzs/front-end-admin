import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import type {
  ConsumerListParams,
  ConsumerProvider,
  ConsumerSort,
} from "@/features/consumer/types/consumer";

export const CONSUMER_LIST_DEFAULTS: ConsumerListParams = {
  tab: "ALL",
  keyword: "",
  sort: "RECENT_JOINED",
  page: 1,
  size: 20,
};

/** 서버가 되는 정렬은 둘뿐이다(AF-48). 생기면 「확인할 일 먼저」를 기본값으로 바꾼다 */
export const CONSUMER_SORT_OPTIONS: Array<PanelSelectOption<ConsumerSort>> = [
  { value: "TASK_FIRST", label: "확인할 일 먼저 · 준비 중", disabled: true },
  { value: "ORDER_COUNT_DESC", label: "누적 주문 많은 순" },
  {
    value: "CLAIM_COUNT_DESC",
    label: "반품 · 교환 많은 순 · 준비 중",
    disabled: true,
  },
  {
    value: "LAST_ORDER_DESC",
    label: "최근 주문 순 · 준비 중",
    disabled: true,
  },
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
