import type {
  PostDeleteReason,
  PostMonitoringStatus,
  PostMonitoringTab,
} from "@/features/post/types";

/** 신고 · 이의 신청을 처리하는 기한 */
export const REVIEW_BUSINESS_DAYS = 3;

export const NOTE_MAX_LENGTH = 500;

/**
 * 주소에 두는 값. `view`가 비면 「신고 · 이의 신청」이다.
 * 옛 주소(`?tab=REPORTED`)는 읽지 않아도 같은 화면이 열린다.
 */
export const POST_URL_DEFAULTS = {
  view: "",
  kind: "",
  status: "ALL",
  showroomId: "",
  keyword: "",
  page: 1,
  size: 20,
};

export const POST_KEYS = {
  LIST: ["admin-post-list"] as const,
  SUMMARY: ["admin-post-summary"] as const,
  DETAIL: ["admin-post-detail"] as const,
  REASONS: ["admin-post-reasons"] as const,
  CLAUSES: ["admin-post-clauses"] as const,
};

/** 「전체」의 상태 거르기. 「게시 중」 「종료」 「비공개」로 거르는 값은 서버에 없다(AJ-38) */
export const STATUS_FILTERS: Array<{
  value: PostMonitoringTab | "PUBLISHED" | "ENDED" | "HIDDEN";
  label: string;
  isUnavailable?: boolean;
}> = [
  { value: "ALL", label: "모든 상태" },
  { value: "PUBLISHED", label: "게시 중", isUnavailable: true },
  { value: "REPORTED", label: "신고 접수" },
  { value: "SUSPENDED", label: "노출 중지" },
  { value: "UNDER_REVIEW", label: "이의 신청" },
  { value: "ENDED", label: "종료", isUnavailable: true },
  { value: "CLOSED", label: "삭제됨" },
  { value: "HIDDEN", label: "비공개", isUnavailable: true },
];

export const STATUS_LABEL: Record<PostMonitoringStatus, string> = {
  PUBLISHED: "게시 중",
  REPORTED: "신고 접수",
  SUSPENDED: "노출 중지",
  UNDER_REVIEW: "이의 신청",
  CLOSED: "삭제됨",
  DRAFT: "작성 중",
};

export const DELETE_REASON_LABEL: Record<PostDeleteReason, string> = {
  SELF: "인플루언서가 직접 삭제",
  APPEAL_REJECTED: "이의 신청 반려",
  APPEAL_EXPIRED: "이의 신청 기한 지남",
  ADMIN: "운영자 삭제",
};

/** 공구 게시물의 노출 중지 사유 — 공구 관리(17)와 같다 */
export const GROUP_BUY_HIDE_REASONS = [
  "표시광고법 위반 문구 · 효과 단정",
  "표시광고법 위반 문구 · 의료적 효능 표현",
  "표시광고법 위반 문구 · 최저가 · 최상급 표현",
  "대가관계 표시 훼손",
  "계약과 다른 상품 · 가격 기재",
  "사실과 다른 정보",
  "기타",
];
