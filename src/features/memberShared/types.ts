/*
  브랜드 · 인플루언서 회원 관리가 함께 쓰는 서버 모양 — 백엔드 `api.admin.common`
  (`AdminMemberListTab` · `AdminMemberListSummary` · `AdminReasonOption` · `AdminSuspensionTermPreview`)과
  `MemberAccountStatusResponse.Term`(1021 기-02)을 그대로 옮겼다. 필드명 = 서버 필드명.
*/

/** 목록 탭 5종 — 건수가 서로 겹치지 않는다(탈퇴 승인 대기 행은 활성 · 정지 탭에서 빠진다) */
export type MemberListTab =
  | "ALL"
  | "ACTIVE"
  | "SUSPENDED"
  | "WITHDRAWAL_PENDING"
  | "WITHDRAWN";

/** 정렬 — back-end AdminMemberListSort */
export type MemberListSort =
  | "TODO_FIRST"
  | "ACTIVE_GROUP_BUYS"
  | "UNSETTLED_AMOUNT"
  | "LEAST_RECENT_LOGIN"
  | "RECENT_JOINED"
  | "NAME";

/** 목록 표시 상태 — 회원 상태에 탈퇴 승인 대기를 얹은 값 */
export type MemberListStatus =
  | "ACTIVE"
  | "SUSPENDED"
  | "WITHDRAWAL_PENDING"
  | "WITHDRAWN";

/** 탭 건수 · 툴바 수치 — 모두 검색어 범위로 센다 */
export interface MemberListSummary {
  total: number;
  active: number;
  suspended: number;
  withdrawalPending: number;
  withdrawn: number;
  /** 탈퇴 승인 대기 탭에서만 — 「최장 대기 N일」. 다른 탭 · 대기 0건이면 null */
  longestPendingDays: number | null;
}

/** 회원의 할 일 한 종류 — back-end AdminMemberTodo. 급한 순으로 1건 이상인 것만 온다 */
export interface AdminMemberTodo {
  key: string;
  label: string;
  /** 운영팀이 할 일 · 회원이 할 일(소비자 화면에서는 브랜드) */
  actor: "OPERATOR" | "MEMBER";
  count: number;
  /** 가장 이른 기한 — 운영팀이 할 일만 */
  dueAt: string | null;
  overdue: boolean;
  target: string;
  /** 한 건이면 그 건, 여러 건이면 null */
  targetId: number | null;
  query: Record<string, string>;
  threadId: number | null;
}

/** 목록 줄의 「처리할 일」 — 가장 급한 일 하나와 나머지 건수 */
export interface MemberTodoRow {
  topTodo: AdminMemberTodo | null;
  otherTodoCount: number;
}

/** 목록 요청 — `useParams`가 주소창과 맞춰 둔다 */
export interface MemberListParams {
  tab: MemberListTab;
  keyword: string;
  sort: MemberListSort;
  page: number;
  size: number;
}

/** 모달 셀렉트 사유 한 줄 — enum 단일 소스라 FE가 목록을 하드코딩하지 않는다 */
export interface AdminReasonOption {
  code: string;
  label: string;
  /** 기타(직접 입력)면 상세 · 안내 필수 */
  detailRequired: boolean;
  /** 정지 사유만 — 그 회원 몫 지급 정지 여부 */
  holdsPayout: boolean | null;
}

/**
 * 정지 모달(M1) 미리보기 — 「이의 신청 기한 · 통지 후 N영업일 이상 · YYYY.MM.DD까지」 · 「소명 검토 · 접수 후 N영업일」.
 * `appealDeadlineAt`은 영업일 기한 23:59:59 KST를 UTC로 바꾼 값(`…T14:59:59Z`)이다.
 */
export interface SuspensionTermPreview {
  appealBusinessDays: number;
  appealDeadlineAt: string;
  /** [정책값 미정]이면 null */
  appealReviewBusinessDays: number | null;
}

/**
 * 정지 기간 · 자동 해제 · 이의 신청 기한(1021 기-02 【잠정】). `endsOn`은 운영자가 고른 KST 날짜(LocalDate),
 * `autoReleaseAt`은 그다음 날 00:00 KST, `appealDeadlineAt`은 영업일 기한 23:59:59 KST — 둘 다 UTC 순간(`…Z`)으로 온다.
 */
export interface SanctionTerm {
  /** 정지 종료일(포함) — 기간 없는 정지면 null */
  endsOn: string | null;
  autoReleaseAt: string | null;
  /** 시작일 · 종료일 포함 일수 */
  periodDays: number | null;
  appealDeadlineAt: string | null;
  appealReviewBusinessDays: number | null;
  /** 이의 신청 기한 영업일 수 — 「통지 후 N영업일 이내」(백엔드 58 6-1 · member.sanction.appeal-business-days) */
  appealBusinessDays: number;
}

/** 운영자 메모 — 누적 기입 · 300자 · 작성자 본인 24시간 내 수정 · 삭제 */
export interface MemberMemo {
  memoId: number;
  authorName: string;
  content: string;
  createdAt: string;
  /** 값이 있으면 「수정됨」 */
  modifiedAt: string | null;
  /** 작성자 본인 · 24시간 이내 · 탈퇴 계정 아님 — 수정 · 삭제 버튼 */
  editable: boolean;
  /** 내가 쓴 메모(작성자 = 요청 운영자 · 백엔드 58 5-27) — editable과 별개. 잠긴 이유 문구를 고른다 */
  mine: boolean;
}

/** 정지 요청 — 세 회원 유형이 같은 모양(`SuspendRequest`) */
export interface MemberSuspendPayload {
  reason: string;
  reasonDetail?: string;
  /** 정지 종료일(포함 · 오늘 이상) — 다음 날 00:00 자동 해제 */
  endsOn: string;
}

/** 정지 해제 요청 — 사유를 비우면 서버가 RESOLVED로 본다 */
export interface MemberReleasePayload {
  reason?: string;
  note?: string;
}

/** 탈퇴 반려 요청 — 기타면 note 필수 */
export interface MemberWithdrawalRejectPayload {
  reason: string;
  note?: string;
}

/** 탈퇴 회원의 사업자 · 정산 정보 분리 보관 — back-end AdminMemberRetention. 탈퇴 전이면 null */
export interface MemberRetention {
  archived: boolean;
  /** 보관 기한(탈퇴 승인일 + 5년) — 보관 중일 때만 */
  keepUntil: string | null;
}
