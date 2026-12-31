import type { PageResponse } from "@/common/types/page";

/*
  어드민 예외 관리 타입 — 백엔드 `AdminOrderExceptionDto`(06d · 40 설계서)와 1:1이다.
  LocalDateTime은 UTC 순간(`…Z`)으로 온다 — 기한 10.07 23:59 KST는 「2026-10-07T14:59:59Z」다.

  예외 관리 화면은 없앴다(1229) — 주문 관리의 「처리할 일」 · 「배송 이상」과 반품·교환의 「처리할 일」이 이 값으로 줄을 만든다.
  기한 · 경과 · 다음 단계 · 처리 주체 문장은 서버가 만든다(FE가 유형별 매핑표를 들지 않는다).
*/

/** `ExceptionTab` — 처리 지연(기본 진입 · 운영자가 개입할 수 있는 유일한 탭) · 배송 예외 */
export type ExceptionTab = "DELAY" | "DELIVERY";

/** `ExceptionKind` — 앞 넷은 처리 지연, 뒤 넷은 배송 예외 탭 소속이다 */
export type ExceptionKind =
  | "SHIP_OVERDUE"
  | "CANCEL_REQUEST_OVERDUE"
  | "INSPECT_OVERDUE"
  | "RESHIP_DELAYED"
  | "PICKUP_UNCONFIRMED"
  | "TRACKING_STALLED"
  | "RETURNING"
  | "COLLECTION_UNSCANNED";

/** 반품·교환 화면이 쓰는 값 */
export interface ClaimIssue {
  kind: ExceptionKind;
  claimId: number | null;
  /** 기한 — 처리 지연만 */
  dueAt: string | null;
  /** 경과 열 문장(「3영업일」 · 「8일 무갱신」) — 예외 관리 API가 없는 서버면 null */
  elapsedLabel: string | null;
  /** 대행 가능 조건 충족(알림 N회 무응답) — 상태가 아니라 조건이다 */
  actOnBehalfAvailable: boolean;
  /** 처리 주체 — 배송 예외만 · CS 답변 문장 */
  handlerLabel: string | null;
}

/**
 * `ExceptionItem` 가운데 화면이 쓰는 값. 예외 관리 API가 없는 서버면 `orderDelayService`가 같은 모양으로 만들고,
 * 서버가 지어 주던 문장(`…Label`)은 null이다.
 */
export interface ExceptionItem extends ClaimIssue {
  /** 대상 열 — 주문번호 또는 접수번호(CLM-). 회수 송장 미조회는 주문번호 */
  targetNumber: string;
  orderId: number;
  deliveryGroupId: number;
  marketId: number;
  brandName: string;
  /** 기준 열 문장 — 배송 예외만(「집화 후 7일」) */
  basisLabel: string | null;
  /** 시스템 자동 알림 횟수 — 재발송 지연 · 배송 예외는 null(「—」) */
  noticeCount: number | null;
  lastNoticeAt: string | null;
  /** 다음 단계 열 — 처리 지연만 */
  nextStepLabel: string | null;
}

/** `ExceptionPage` — 목록 응답. `asOf`는 경과 · 다음 회차 계산의 서버 기준 시각 */
export interface ExceptionPage {
  asOf: string;
  page: PageResponse<ExceptionItem>;
}

/** `ExceptionSummary` — 탭 · 유형 건수는 필터 · 검색과 무관한 전체 기준 */
export interface ExceptionSummary {
  asOf: string;
  /** DELAY가 06a 툴바 「처리 지연 N건」이다 */
  tabCounts: Record<ExceptionTab, number>;
  /** 유형 전부(0건 포함) */
  kindCounts: Record<ExceptionKind, number>;
  /** 툴바 「대행 가능 N건」 — 처리 지연 중 대행 조건 충족 */
  actOnBehalfCount: number;
  /** 사이드바 배지 */
  badge: number;
  /** 배지 범위 — ALL(처리 지연 + 배송 예외) · DELAY(처리 지연만) */
  badgeScope: "ALL" | "DELAY";
}
