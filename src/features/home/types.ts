/*
  어드민 홈 · 사이드바 배지 — 백엔드 `AdminHomeDto`(origin/main · 1017 설계서 6절)와 1:1.
  필드명 · nullable은 DTO 그대로다. 시각 필드는 전부 UTC 순간(`…Z`)이다 → parseServerDateTime:
  - `asOf` · `metricsToday.asOf` · `Integration.since`는 now() 기반 이벤트 시각
  - `ScheduleItem.time`은 공구 시작 · 종료 · 정산 확인 마감 · 조정 기한 같은 입력 · 기한 시각 — 서버가 한국 시각으로
    계산해 UTC로 바꿔 내린다(23:59 KST = `…T14:59:59Z`)
*/

/** 연동 3종 — PG · DELIVERY_TRACKING · E_SIGN */
export type IntegrationKey = "PG" | "DELIVERY_TRACKING" | "E_SIGN";

export type IntegrationStatus =
  "OK" | "DEGRADED" | "DOWN" | "DISABLED" | "NOT_INTEGRATED";

export interface AdminHomeIntegration {
  key: IntegrationKey | string;
  label: string;
  status: IntegrationStatus | string;
  /** 장애 시작 시각(DEGRADED) — UTC 순간 */
  since: string | null;
  message: string | null;
  /** 영향받는 큐 — 배너 「배송 이상」 */
  affectedQueues: Array<string>;
}

/** 급한 정도 — 선언 순서가 정렬 순서(서버가 정렬해 내린다) */
export type TodoUrgency =
  "FAILED" | "OVERDUE" | "EXECUTION_PENDING" | "DUE_SOON" | "WAITING";

/** 사이드바 메뉴 코드 */
export type TodoMenu =
  | "ONBOARDING"
  | "MEMBERS"
  | "CONTRACTS"
  | "GROUP_BUYS"
  | "TRANSACTIONS"
  | "SETTLEMENTS"
  | "CS"
  | "POSTS"
  | "PRODUCTS";

/**
 * 이동 대상 — REFUND · SETTLEMENT · INQUIRY · GROUP_BUY · SELLER_APPLICATION ·
 * CREATOR_APPLICATION · CONTRACT · CHANGE_REQUEST · BRAND · CREATOR · PRODUCT · CLAIM · POST ·
 * PRODUCT_INQUIRY · QUEUE(목록 필터)
 */
export type TodoTargetType =
  | "REFUND"
  | "SETTLEMENT"
  | "INQUIRY"
  | "GROUP_BUY"
  | "SELLER_APPLICATION"
  | "CREATOR_APPLICATION"
  | "CONTRACT"
  | "CHANGE_REQUEST"
  | "BRAND"
  | "CREATOR"
  | "PRODUCT"
  | "CLAIM"
  | "POST"
  | "PRODUCT_INQUIRY"
  | "QUEUE";

export interface AdminHomeTarget {
  type: TodoTargetType | string;
  id: number | null;
  /** QUEUE일 때 서버 기준 목록 경로 · 필터(예: `/group-buys?queue=OPEN_REVIEW`) — FE 경로가 아니다 */
  filter: string | null;
}

export interface AdminHomeTodoRow {
  urgency: TodoUrgency | string;
  /** 상태 배지 문구 — 서버 문구 그대로(「환불 실패」 · 「분배 실패」 · 「기한 초과」 · 「D-1」 · 「대기」 …) */
  badge: string;
  /** 큐 코드(예: OPEN_REVIEW · CONTRACT_REVIEW) */
  queue: string;
  title: string;
  detail: string | null;
  menu: TodoMenu | string;
  /** 경과 — 가장 오래된 건 기준(「2일 경과」) */
  ageText: string | null;
  /** 기한 문구(「마감 10.23」 · 「+3시간」) */
  dueText: string | null;
  target: AdminHomeTarget;
  /** 이 행이 대표하는 건수 — 건별 행은 1 */
  count: number;
  /** 기한 — 여러 건을 묶은 행은 그중 가장 이른 기한 */
  dueAt: string | null;
  overdue: boolean;
}

export interface AdminHomeTodo {
  /** 합계 = 사이드바 배지 합(회원 수 제외) */
  total: number;
  failed: number;
  overdue: number;
  /** 기한 임박 = 집행 대기 + D-1 */
  dueSoon: number;
  waiting: number;
  /** 오늘 처리 완료 — 운영팀 전체 · 처리 시각이 있는 큐만 */
  processedToday: number;
  note: string;
  rows: Array<AdminHomeTodoRow>;
}

export type ScheduleResult =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "ACTION_REQUIRED"
  | "DONE"
  | "FAILED"
  | "EXPIRED"
  | "WITHDRAWN";

export type ScheduleKind =
  | "GROUP_BUY_OPEN"
  | "GROUP_BUY_END"
  | "SETTLEMENT_PAYOUT"
  | "SETTLEMENT_REVIEW_DUE"
  | "ADJUSTMENT_DEADLINE"
  | "ADMIN_SUSPENSION_EXECUTE"
  | "CONTRACT_SIGN_DUE"
  | "TAX_INVOICE_DUE";

export interface AdminHomeScheduleItem {
  /** UTC 순간(`…Z`) — 한국 시각으로 계산한 일정 · 기한 */
  time: string;
  kind: ScheduleKind | string;
  title: string;
  detail: string | null;
  target: AdminHomeTarget;
  result: ScheduleResult | string;
  /** 오른쪽에 적는 상태 글 */
  resultLabel: string;
}

/** `GET /v1/admin/home/schedule` */
export interface AdminHomeSchedule {
  from: string;
  to: string;
  items: Array<AdminHomeScheduleItem>;
}

/** 이번 달 거래액과 최근 14일 — 결제 시각 기준, 취소 포함 */
export interface HomePaidSales {
  /** 이번 달 1일부터 지금까지 */
  monthAmount: number;
  /** 오래된 날부터. 마지막이 오늘(지금까지) */
  days: Array<{ date: string; amount: number }>;
}

/** 판매 중인 공구 한 줄 */
export interface HomeSellingGroupBuy {
  groupBuyId: number;
  title: string;
  brandName: string;
  showroomName: string;
  startAt: string;
  endAt: string;
  /** 취소한 것은 빠진다 */
  soldQuantity: number;
  minQuantity: number;
  todayOrders: number;
}

/** 할 일 칸(화면에서만 쓰는 구분) — `TODO_QUEUES`가 큐를 칸으로 나눈다 */
export type TodoStage =
  "CONTRACT" | "OPEN" | "SELLING" | "DELIVERY" | "SETTLEMENT" | "MEMBER";

export type TodayMetricKey = "ORDERS" | "PAID_AMOUNT" | "SIGNUPS" | "CLAIMS";

export interface AdminHomeMetricItem {
  key: TodayMetricKey | string;
  label: string;
  /** 오늘 00:00 ~ 지금 */
  today: number;
  /** 어제 00:00 ~ 어제 이 시각 */
  yesterdaySameTime: number;
}

export interface AdminHomeMetricsToday {
  asOf: string;
  items: Array<AdminHomeMetricItem>;
}

/** GET /v1/admin/home */
export interface AdminHome {
  asOf: string;
  integrations: Array<AdminHomeIntegration>;
  todo: AdminHomeTodo;
  todaySchedule: Array<AdminHomeScheduleItem>;
  metricsToday: AdminHomeMetricsToday;
  paidSales: HomePaidSales;
  /** 끝나는 날이 가까운 5건 */
  sellingGroupBuys: { total: number; items: Array<HomeSellingGroupBuy> };
}

/** GET /v1/admin/badges — 홈 할 일과 같은 큐 계산 */
export interface AdminBadges {
  onboarding: {
    total: number;
    brand: number;
    creator: number;
    changeRequests: number;
  };
  members: {
    /** 탈퇴 승인 검토 */
    todo: number;
    brandCount: number;
    creatorCount: number;
    userCount: number;
    brandWithdrawalPending: number;
    creatorWithdrawalPending: number;
  };
  /**
   * 검토 대기 · 서명 확인 · 공구 생성 대기 · 해지 요청(계약 요약 actionRequiredCount와 같다).
   * 재발송 요청은 소통 스레드에서 끝나 넣지 않는다(시안 rev.8 ② · 백엔드 58 5-33)
   */
  contracts: number;
  groupBuys: number;
  transactions: number;
  settlements: number;
  cs: {
    /** CS 조치 필요 합 = 1:1 문의 답변 대기 + 상품 문의 삭제 요청 */
    total: number;
    inquiries: number;
    /** 상품 문의 삭제 요청 */
    productInquiryDeleteRequests: number;
  };
  posts: {
    /** 게시물 조치 필요 합(소통 스레드 제외) */
    total: number;
    general: number;
    /** 운영팀 채널 가운데 답할 것 — 할 일 합계에 들지 않는다 */
    threads: number;
  };
  /** 상품 재검토 대기 */
  products: number;
}
