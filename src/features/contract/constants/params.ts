import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import type {
  AdminContractBoardGroup,
  AdminContractSort,
  ContractStatus,
} from "@/features/contract/types";

export const CONTRACT_LIST_PATH = "/contract";
export const GROUP_BUY_LIST_PATH = "/group-buy";
export const BRAND_PATH = "/market/list";
export const INFLUENCER_PATH = "/showroom/list";
/** 운영팀 채널 · 1:1 스레드를 보는 화면 */
export const THREAD_PATH = "/monitoring/threads";

export interface ContractListState {
  tab: AdminContractBoardGroup;
  sort: AdminContractSort;
  keyword: string;
  page: number;
  size: number;
}

export const CONTRACT_LIST_DEFAULTS: ContractListState = {
  tab: "TODO",
  sort: "RECENT_DESC",
  keyword: "",
  page: 1,
  size: 20,
};

/** 서버가 한 번에 주는 최대 개수 */
export const CONTRACT_MAX_SIZE = 100;

export const CONTRACT_DUE_SORT: Array<PanelSelectOption<"">> = [
  { value: "", label: "기한 가까운 순" },
];

export const CONTRACT_DONE_SORT: Array<PanelSelectOption<AdminContractSort>> = [
  { value: "RECENT_DESC", label: "최근 순" },
  { value: "START_AT_ASC", label: "공구 시작 빠른 순" },
];

export const CLOSED_LABEL: Partial<Record<ContractStatus, string>> = {
  DECLINED: "거절",
  EXPIRED: "만료",
  CANCELED: "취소",
  TERMINATED: "해지",
};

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
