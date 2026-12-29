export const ORDER_QUERY_KEYS = {
  LIST: "admin-order-list",
  SUMMARY: "admin-order-summary",
  DETAIL: "admin-order-detail",
  /** 대신 처리할 수 있게 된 일 — 왼쪽 메뉴 숫자도 이 값이다 */
  TASKS: "admin-order-tasks",
  /** 배송 이상의 「다음에 일어날 일」 */
  ISSUES: "admin-order-issues",
  BRAND_OPTIONS: "admin-order-brand-options",
  GROUP_BUY_OPTIONS: "admin-order-group-buy-options",
  CREATOR_OPTIONS: "admin-order-creator-options",
} as const;
