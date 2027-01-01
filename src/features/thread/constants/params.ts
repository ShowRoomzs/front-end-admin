import type {
  MessageTargetType,
  ThreadViewReason,
} from "@/features/thread/types";

/** 이 화면의 경로 — 운영팀 채널(시안 20a). 다른 화면은 `?threadId=`만 붙여 들어온다 */
export const THREAD_PAGE_PATH = "/monitoring/threads";

/*
  바깥 화면 링크 — 라우트(common/router/routes.tsx)에 있는 것만 건다.
  회원 상세는 브랜드 회원 관리(15) `/market/list/:marketId` · 인플루언서 회원 관리(18) `/showroom/list/:creatorId`
  — 채널의 `memberId`가 곧 마켓 id · 크리에이터 id다(서버 `AdminChannelMemberNumber`).
*/
export const INQUIRY_PATH = "/support/inquiry";
export const CONTRACT_DETAIL_PATH = "/contract";
export const GROUP_BUY_DETAIL_PATH = "/group-buy";
export const SETTLEMENT_DETAIL_PATH = "/settlement/group-buy";
export const CHANGE_REQUEST_PATH = "/market/change-requests";
export const BRAND_MEMBER_DETAIL_PATH = "/market/list";
export const INFLUENCER_MEMBER_DETAIL_PATH = "/showroom/list";

/** 요청 카드에서 그 대상의 상세로 가는 링크 */
export const REQUEST_TARGET_LINK: Record<
  MessageTargetType,
  { path: string; label: string }
> = {
  PRODUCT: { path: "/product/list", label: "상품 상세" },
  PRODUCT_INQUIRY: { path: "/support/product-inquiry", label: "상품 문의" },
  CONTRACT: { path: CONTRACT_DETAIL_PATH, label: "계약 상세" },
  GROUP_BUY: { path: GROUP_BUY_DETAIL_PATH, label: "공구 상세" },
  POST: { path: "/monitoring/posts", label: "게시물" },
  CLAIM: { path: "/order/claim", label: "반품·교환 상세" },
};

/** 이슈·스레드(시안 20b) */
export const ISSUE_PAGE_PATH = "/monitoring/issues";

/** 두 사람의 스레드를 이름으로 찾은 모습 */
export const threadSearchPath = (name: string) =>
  `${ISSUE_PAGE_PATH}?keyword=${encodeURIComponent(name)}`;

export type ChannelTab = "BRAND" | "INFLUENCER";

export const TAB_ROLE_LABEL: Record<ChannelTab, string> = {
  BRAND: "브랜드",
  INFLUENCER: "인플루언서",
};

export const PARTY_LABEL = {
  SELLER: "브랜드",
  CREATOR: "인플루언서",
} as const;

/** 「전체 메시지」 · 자주 쓰는 답변의 글자 수(AJ-52 · AJ-53) */
export const TITLE_MAX_LENGTH = 100;
export const QUICK_REPLY_MAX_LENGTH = 1000;

/** 이슈에서 두 사람의 스레드를 열 때의 사유(AJ-48) */
export const ISSUE_READ_REASONS: Array<ThreadViewReason> = [
  "AMOUNT_CHECK",
  "INQUIRY_SUPPORT",
  "FRAUD_INVESTIGATION",
  "AUTHORITY_COOPERATION",
];
/** 「스레드」에서 찾아 열 때의 사유(AJ-56) */
export const THREAD_READ_REASONS: Array<ThreadViewReason> = [
  "TERMINATION_CHECK",
  "FIXED_FEE_CHECK",
  "SANCTION_APPEAL_CHECK",
  "FRAUD_INVESTIGATION",
  "AUTHORITY_COOPERATION",
];
export const READ_REASON_LABEL: Record<ThreadViewReason, string> = {
  AMOUNT_CHECK: "금액 사실 확인",
  INQUIRY_SUPPORT: "문의 응대",
  TERMINATION_CHECK: "계약 해지 · 공구 중단 확인",
  FIXED_FEE_CHECK: "원고료(고정 지급) 확인",
  SANCTION_APPEAL_CHECK: "정지 이의 신청 확인",
  FRAUD_INVESTIGATION: "부정 거래 조사",
  AUTHORITY_COOPERATION: "수사기관 협조",
};

/** 목록 · 메시지 페이지 크기 */
export const CHANNEL_PAGE_SIZE = 30;
export const MESSAGE_PAGE_SIZE = 30;

/*
  폴링 간격(ms) — 실시간 푸시가 없다(36 설계 0-2). 요약은 설계서 3-2 「30~60초」의 아래 끝,
  목록 · 메시지는 설계서가 정하지 않아 파트너센터 연결·소통과 같은 값을 쓴다.
*/
export const SUMMARY_POLL_INTERVAL = 30_000;
export const LIST_POLL_INTERVAL = 15_000;
export const MESSAGE_POLL_INTERVAL = 8_000;

/*
  첨부 제한 — 개수 · 용량은 서로 독립인 두 축이다(서버가 전송 때 다시 검사한다).
  허용 확장자는 서버 AllowedAttachmentExtensions와 같은 목록(default-deny).
*/
export const ATTACHMENT_COUNT_MAX = 20;
export const ATTACHMENT_TOTAL_SIZE_MAX = 500 * 1024 * 1024;

export const ALLOWED_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "svg",
  "heic",
  "heif",
];
export const ALLOWED_VIDEO_EXTENSIONS = [
  "mp4",
  "mov",
  "avi",
  "wmv",
  "mkv",
  "webm",
  "m4v",
];
export const ALLOWED_DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "hwp",
  "hwpx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "rtf",
  "zip",
  "rar",
  "7z",
];
export const ALLOWED_EXTENSIONS = [
  ...ALLOWED_IMAGE_EXTENSIONS,
  ...ALLOWED_VIDEO_EXTENSIONS,
  ...ALLOWED_DOCUMENT_EXTENSIONS,
];
