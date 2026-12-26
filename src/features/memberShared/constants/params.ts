import type { MemberListParams } from "@/features/memberShared/types";

export const MEMBER_LIST_INITIAL_PARAMS: MemberListParams = {
  tab: "ALL",
  keyword: "",
  page: 1,
  size: 20,
};

/** 정지 상세 사유 · 해제 메모 · 반려 안내 최대 글자 수(서버 @Size(max = 500)) */
export const REASON_DETAIL_MAX_LENGTH = 500;

/** 운영팀 소통 스레드 — 소명 경로(20a) */
export const THREAD_PATH = "/monitoring/threads";
export const threadPath = (threadId: number) =>
  `${THREAD_PATH}?threadId=${threadId}`;
