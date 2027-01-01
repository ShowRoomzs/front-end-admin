import type {
  PostDeleteReason,
  PostKind,
  PostMonitoringStatus,
  PostMonitoringTab,
} from "@/features/post/types";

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

/** 「전체」의 상태 거르기 */
export const STATUS_FILTERS: Array<{
  value: PostMonitoringTab;
  label: string;
}> = [
  { value: "ALL", label: "모든 상태" },
  { value: "PUBLISHED", label: "게시 중" },
  { value: "REPORTED", label: "신고 접수" },
  { value: "SUSPENDED", label: "노출 중지" },
  { value: "UNDER_REVIEW", label: "이의 신청" },
  { value: "ENDED", label: "종료" },
  { value: "CLOSED", label: "삭제됨" },
  { value: "PRIVATE", label: "비공개" },
];

export const KIND_FILTERS: Array<{ value: PostKind | ""; label: string }> = [
  { value: "", label: "모든 게시물" },
  { value: "GENERAL", label: "일반 게시물" },
  { value: "GROUP_BUY", label: "공구 게시물" },
];

export const STATUS_LABEL: Record<PostMonitoringStatus, string> = {
  PUBLISHED: "게시 중",
  REPORTED: "신고 접수",
  SUSPENDED: "노출 중지",
  UNDER_REVIEW: "이의 신청",
  ENDED: "종료",
  PRIVATE: "비공개",
  CLOSED: "삭제됨",
  DRAFT: "작성 중",
};

export const DELETE_REASON_LABEL: Record<PostDeleteReason, string> = {
  SELF: "인플루언서가 직접 삭제",
  APPEAL_REJECTED: "이의 신청 반려",
  APPEAL_EXPIRED: "이의 신청 기한 지남",
  ADMIN: "운영자 삭제",
};
