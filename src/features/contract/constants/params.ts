import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import type {
  AdminContractSort,
  ContractStatus,
} from "@/features/contract/types";

export const CONTRACT_LIST_PATH = "/contract";
export const GROUP_BUY_LIST_PATH = "/group-buy";
export const BRAND_PATH = "/market/list";
export const INFLUENCER_PATH = "/showroom/list";
/** 운영팀 채널 · 1:1 스레드를 보는 화면 */
export const THREAD_PATH = "/monitoring/threads";

/** 처리할 일 · 기다리는 중 · 계약 성립 · 종료 */
export type ContractListTab = "task" | "wait" | "done" | "closed";

export interface ContractListState {
  tab: ContractListTab;
  /** 비어 있으면 그 탭의 첫 정렬 */
  sort: AdminContractSort | "";
  keyword: string;
  page: number;
  size: number;
}

export const CONTRACT_LIST_DEFAULTS: ContractListState = {
  tab: "task",
  sort: "",
  keyword: "",
  page: 1,
  size: 20,
};

/** 서버 목록이 한 번에 주는 최대 개수 — 20 · 50만 받는다 */
export const CONTRACT_SERVER_MAX_SIZE = 50;

export const CONTRACT_DUE_SORT: Array<PanelSelectOption<"">> = [
  { value: "", label: "기한 가까운 순" },
];

export const CONTRACT_DONE_SORT: Array<
  PanelSelectOption<ContractListState["sort"]>
> = [
  { value: "", label: "최근 순" },
  { value: "START_AT_ASC", label: "공구 시작 빠른 순" },
];

/** 계약 성립 · 종료는 서버가 50개까지만 준다 */
export const CONTRACT_DONE_SIZES: Array<PanelSelectOption<number>> = [
  { value: 20, label: "20개씩" },
  { value: 50, label: "50개씩" },
  { value: 100, label: "100개씩", disabled: true },
];

export const CLOSED_LABEL: Partial<Record<ContractStatus, string>> = {
  DECLINED: "거절",
  EXPIRED: "만료",
  CANCELED: "취소",
  TERMINATED: "해지",
};

/** 메뉴 숫자와 같은 요약을 다시 받는 간격(ms) */
export const CONTRACT_SUMMARY_POLL_INTERVAL = 30_000;

/** 모두싸인은 API를 쓰지 않아 운영자가 직접 열어 확인한다 */
export const MODUSIGN_DASHBOARD_URL = "https://app.modusign.co.kr";

export const GROUP_BUY_STATUS_LABEL: Record<string, string> = {
  PREPARING: "준비 중",
  READY: "준비 완료",
  IN_PROGRESS: "판매 중",
  SUSPENSION_SCHEDULED: "중단 예정",
  ENDED: "종료",
  SETTLED: "정산 완료",
  SUSPENDED: "중단",
  TERMINATED: "해지",
};

/** 서버 @Size — 반려 · 취소 · 해지 설명 1000자, 해지 요청 반려 500자 */
export const EXPLANATION_MAX = 1000;
export const TERMINATION_REJECT_NOTE_MAX = 500;
