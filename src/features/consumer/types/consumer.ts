import type { PageInfo } from "@/common/types";
import type { MemberTopTask } from "@/features/memberShared/types";

/**
 * 계정 상태 3종 (§25-3).
 *
 * 서버 `UserStatus`에는 `DORMANT`(휴면)도 있지만 탭을 두지 않았다 — 휴면으로 전환하는
 * 경로가 아직 없어서다(휴면 배치 미구현). 값이 생겨도 전체 탭에서는 보이므로 목록에서
 * 사라지지 않는다.
 */
export type ConsumerStatus = "NORMAL" | "DORMANT" | "WITHDRAWN" | "SUSPENDED";

/** 목록 상태 탭 — 서버 `AdminUserTab`과 1:1 */
export type ConsumerTab = "ALL" | "ACTIVE" | "SUSPENDED" | "WITHDRAWN";

/**
 * 정렬 — 서버 `AdminUserSort`에는 `RECENT_JOINED` · `ORDER_COUNT_DESC`(와 쓰지 않는 회원번호순)만 있다.
 * 나머지는 화면에서 고를 수 없게 두고(AF-48), 서버에 생기면 이름을 서버 값으로 맞춘다.
 */
export type ConsumerSort =
  | "TASK_FIRST"
  | "ORDER_COUNT_DESC"
  | "CLAIM_COUNT_DESC"
  | "LAST_ORDER_DESC"
  | "RECENT_JOINED";

/** 가입 수단 — 서버 `ProviderType`. 소비자 앱에는 카카오 · 네이버 · Apple · Google만 있다 */
export type ConsumerProvider =
  "KAKAO" | "NAVER" | "APPLE" | "GOOGLE" | "FACEBOOK" | "LOCAL";

export interface ConsumerListItem {
  userId: number;
  /** `CST-88231` — 서버가 포맷해서 내려준다. 프론트에서 접두사를 붙이지 말 것 */
  memberNo: string;
  nickname: string;
  /**
   * 가운데 1자 마스킹(홍*동).
   *
   * **마스킹은 서버가 끝낸다.** 목록에는 해제 경로가 없어(§25-1) 원본이 응답에 아예
   * 담기지 않는다 — 화면이 가리는 방식이면 페이로드에 전체 값이 남아 열람 통제가
   * 성립하지 않는다. 그러니 여기서 다시 가공하지 말고 받은 문자열을 그대로 그린다.
   */
  maskedName: string;
  /** 가운데 4자리 마스킹(010-****-1234) — 뒤 4자리가 남아 검색·대조가 된다 */
  maskedPhone: string;
  providerType: ConsumerProvider;
  joinedAt: string;
  /** 모두 취소된 주문은 세지 않는다 */
  orderCount: number;
  status: ConsumerStatus;
  /** 서버가 내리기 전에는 값이 없다(AF-48) */
  topTask?: MemberTopTask | null;
}

/** 탭 건수 — 검색어 범위로 센다 */
export interface ConsumerListSummary {
  total: number;
  active: number;
  suspended: number;
  withdrawn: number;
  /**
   * 최근 30일 신규 정지 — **정지 탭에서만** 값이 있고 다른 탭에서는 null이다.
   *
   * 전체 탭의 4분할 요약을 정지 탭에 그대로 두면 지금 보고 있는 범위와 어긋나므로,
   * 서버가 탭에 맞춰 이 값을 채워 준다(§25-3).
   */
  newSuspendedIn30Days: number | null;
}

export interface ConsumerListResponse {
  content: Array<ConsumerListItem>;
  pageInfo: PageInfo;
  summary: ConsumerListSummary;
}

export interface ConsumerListParams {
  tab: ConsumerTab;
  /** 회원번호(CST-) · 닉네임 · 휴대폰 뒤 4자리 — 축을 서버가 판별한다 */
  keyword: string;
  sort: ConsumerSort;
  page: number;
  size: number;
}
