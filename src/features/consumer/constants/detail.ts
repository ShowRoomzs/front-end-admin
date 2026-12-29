import type {
  DeviceType,
  PendingChipTarget,
} from "@/features/consumer/types/consumerDetail";

/** 목록 경로 — 상세 경로는 `${CONSUMER_LIST_PATH}/:userId` */
export const CONSUMER_LIST_PATH = "/member/list";

export const consumerDetailPath = (userId: number) =>
  `${CONSUMER_LIST_PATH}/${userId}`;

/**
 * 가린 정보를 연 뒤 다시 가려질 때까지(초) — 서버가 남은 초(`unmask.remainingSeconds`)를 주지 않을 때만 쓴다.
 */
export const UNMASK_SESSION_FALLBACK_SECONDS = 600;

/** 최근 로그인 기기 — 알 수 없으면 적지 않는다 */
export const DEVICE_LABELS: Record<DeviceType, string | null> = {
  IPHONE: "iOS 앱",
  ANDROID: "Android 앱",
  DESKTOP_CHROME: "PC (크롬)",
  DESKTOP_EDGE: "PC (엣지)",
  UNKNOWN: null,
};

/** 할 일 · 최근 문의가 가리키는 관리 화면 */
export const PENDING_TARGET_PATHS: Record<PendingChipTarget, string> = {
  INQUIRIES: "/support/inquiry",
  PRODUCT_INQUIRIES: "/support/product-inquiry",
  ORDERS: "/order/list",
  CLAIMS: "/order/claim",
  REFUNDS: "/order/refund",
};

/** 상세의 반품 · 교환 표에 보이는 건수 */
export const RECENT_CLAIM_COUNT = 5;
/** 목록 요약에 보이는 최근 주문 · 최근 문의 건수 */
export const SUMMARY_ORDER_COUNT = 3;
export const SUMMARY_INQUIRY_COUNT = 2;
