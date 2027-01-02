/*
  환불 관리(06c) — 백엔드 `AdminTransactionDto` 06c 절과 1:1.
  enum은 `domain/order/type/*`의 실제 상수다. LocalDateTime은 UTC 순간(`…Z`) ISO 문자열로 온다.
*/
import type { PageParams } from "@/common/types/page";
import type { RecordMemo } from "@/features/recordMemo/types";

// ------------------------------------------------------------------ enum

/** 탭 — 집행 대기(처리 중 포함) · 실패 · 완료 */
export type RefundTab = "PENDING" | "FAILED" | "DONE";

/** 맨 위 글자 줄의 묶음 */
export type RefundView = "TODO" | "WAITING" | "DONE" | "REJECTED" | "ALL";

/** 환불하기 · 다시 보내기 · 계좌로 보내기 · PG 결과 확인 중 · 계좌 등록 전 */
export type RefundTodoKind =
  | "EXECUTE"
  | "RETRY"
  | "TRANSFER"
  | "PG_CHECKING"
  | "ACCOUNT_WAITING";

/** 환불계좌를 다시 요청하는 까닭 */
export type RefundAccountReason =
  | "HOLDER_MISMATCH"
  | "ACCOUNT_INVALID"
  | "UNRECEIVABLE";

/** 경로 셀렉트 — 서버가 발생 경로(`RefundTaskSource`) 집합으로 바꾼다 */
export type RefundRoute =
  | "CANCEL"
  | "RETURN"
  | "RETURN_SHIPMENT"
  | "EXCHANGE"
  | "OPERATOR"
  /** 귀책 변경 운임 환급(1021 기-93) */
  | "FREIGHT";
/** 빈 문자열 = 경로 전체(쿼리에서 빠진다) · DELAY = 지연배상금이 붙은 환불만(`delayedOnly`) */
export type RefundRouteFilter = "" | RefundRoute | "DELAY";

export type RefundSort = "LATEST" | "AMOUNT_DESC";

/** 발생 경로 — `RefundTaskSource` */
export type RefundTaskSource =
  | "CANCEL_REQUEST_APPROVED"
  | "SELLER_DIRECT_CANCEL"
  | "RETURN_COMPLETED"
  | "CLAIM_RETURN_PASSED"
  | "OPERATOR_REASON"
  | "USER_CANCEL_BEFORE_PREPARE"
  | "CLAIM_PAYMENT_CANCELLED"
  | "LOST_IN_TRANSIT"
  /** 귀책 변경 운임 환급(1021 기-93) */
  | "FREIGHT_REFUND"
  /** 추적 정지 · 소비자 환불 선택(1021 기-15) */
  | "STALL_REFUND_CHOSEN";

/** `RefundMethod` — PG 취소 · 원래 결제액 초과분의 운영자 계좌 송금(기록만) */
export type RefundMethod = "PG_CANCEL" | "BANK_TRANSFER";

/** 출처 — `RefundTaskOrigin` (PG 자동 · 운영자 사유) */
export type RefundTaskOrigin = "PG_AUTO" | "OPERATOR";

/** 큐 상태 — `RefundTaskStatus`. EXECUTING은 집행 대기 탭의 「처리 중」, VOID는 어느 탭에도 없다 */
export type RefundTaskStatus =
  | "PENDING"
  | "EXECUTING"
  | "DONE"
  | "FAILED"
  | "VOID";

/** 운영자 사유 — `OperatorRefundReason` */
export type OperatorRefundReason =
  | "NOT_RECEIVED"
  | "DISPUTE_ACCEPTED"
  | "POST_CONFIRM_DEFECT"
  | "RECALL"
  | "INSPECTION_UNANSWERED";

export type ClaimChargeType =
  | "EXCHANGE_RESHIP"
  | "REJECT_RESHIP"
  | "OVERTURN_RESHIP";

export type ClaimChargeStatus =
  | "PENDING"
  | "PAID"
  | "DEDUCTED"
  | "COVERED"
  | "VOID"
  | "REFUNDED"
  | "WAIVED";

/** 서버는 String으로 내린다 — ORIGINAL 원래 결제 · ADDITIONAL 추가 결제(교환 · 반려 재발송비) */
export type RefundPaymentKind = "ORIGINAL" | "ADDITIONAL";

/** 집행 결과 — 서버는 String으로 내린다 */
export type RefundExecuteOutcome = "DONE" | "FAILED" | "UNKNOWN" | "SKIPPED";

// ------------------------------------------------------------------ 목록

/** `GET /v1/admin/refunds/summary` 조건 */
export interface RefundFilterQuery {
  route?: RefundRoute;
  marketId?: number;
  userId?: number;
  /** 지연배상금이 붙은 환불만 */
  delayedOnly?: boolean;
  /** 처리한 날(yyyy-MM-dd · 한국 날짜) — 끝난 환불에만 걸린다 */
  from?: string;
  to?: string;
  /** 한 칸 검색 — 묶음 · 조건 · 기간을 무시하고 전체에서 찾는다 */
  q?: string;
}

/** `GET /v1/admin/refunds?view=` 조건 */
export interface RefundListQuery extends RefundFilterQuery, PageParams {
  view: RefundView;
  sort?: RefundSort;
}

/** 처리한 날 */
export type RefundPeriod = "DAY" | "WEEK" | "MONTH";

/** 주소창에 남는 목록 조건 — 비어 있으면 들어온 경로에 맞춰 채운다 */
export interface RefundListParams extends PageParams {
  tab: string;
  route: string;
  marketId: string;
  period: string;
  sort: string;
  keyword: string;
  /** 소비자 상세(13)에서 넘어온 진입 — 그 소비자의 환불만 */
  userId: string;
}

/** 바로잡은 목록 조건 */
export interface RefundListState {
  tab: RefundView;
  route: RefundRouteFilter;
  marketId: string;
  period: RefundPeriod;
  sort: RefundSort;
  keyword: string;
  userId: string;
  page: number;
  size: number;
}

/** `AdminRefundListItem` — 목록 한 행 + 액션 가능 여부 */
export interface RefundItem {
  refundTaskId: number;
  /** RFD-918 */
  refundNo: string;
  orderId: number;
  orderNumber: string;
  deliveryGroupId: number;
  subOrderNumber: string | null;
  brandName: string;
  source: RefundTaskSource;
  route: RefundRoute;
  /** 경로 열 — 서버 문장 */
  sourceLabel: string;
  /** 경로 보조(회색) — CLM-3008 · CRQ-… */
  sourceRef: string | null;
  origin: RefundTaskOrigin;
  /** 출처 열 — PG 자동(중립) · 운영자 사유(경고) */
  originLabel: string;
  reasonLabel: string | null;
  reasonDetail: string | null;
  paymentKind: RefundPaymentKind;
  partial: boolean;
  paymentMethodLabel: string | null;
  /** 결제 열 — 「카드 · 원래 부분」 */
  paymentLabel: string | null;
  amount: number;
  status: RefundTaskStatus;
  statusLabel: string;
  /** 상태 보조 — 「편입 09.18 14:20 · 김운영」 · 실패 사유 · 「집행 김운영 · 재확인」 */
  statusNote: string | null;
  attempt: number;
  lastError: string | null;
  /** 「일시」 열 — 집행 대기 = 편입 · 실패 = 마지막 실패 · 완료 = 집행 */
  displayAt: string | null;
  createdAt: string;
  executedAt: string | null;
  /** [집행] · [재시도] 가능 — 대기 · 실패이고 결제가 있다 */
  executable: boolean;
  /** [철회] 가능 — 집행 전 운영자 사유 환불(반려 이의 인용 제외) */
  voidable: boolean;
  /** [수동 완료 기록] 가능 — 대기 · 실패(계좌 송금 행 제외) */
  manuallyCompletable: boolean;
  /** 환불 수단 — BANK_TRANSFER면 결제 열 「계좌 송금」 · [송금 처리] */
  method: RefundMethod;
  /** [송금 완료 기록] 가능 — 송금 대기(BANK_TRANSFER ∧ PENDING) */
  transferable: boolean;
  /** 끝난 환불과 곧 저절로 나갈 환불은 null */
  todoKind: RefundTodoKind | null;
  todoKindLabel: string | null;
  /** 환불 기한 — 끝났거나 계좌 등록 전이면 null */
  dueAt: string | null;
  overdue: boolean;
  consumerName: string;
  /** 환불했거나 거절한 시각 */
  processedAt: string | null;
  /** 「자동」 또는 운영자 이름 */
  processedByName: string | null;
  rejection: RefundRejection | null;
  /** 묶음 조회에서만 채워진다 */
  lastMemo: RecordMemo | null;
  /** 지연배상금 — 기한 안이면 0 */
  delayCompensation?: number;
  /** 계좌 등록을 다시 알리는 날(yyyy-MM-dd) — 더 보낼 알림이 없으면 null */
  nextNoticeDate?: string | null;
}

/** `AdminRefundRejection` */
export interface RefundRejection {
  reason: string | null;
  operatorName: string | null;
  rejectedAt: string;
}

// ------------------------------------------------------------------ 요약

/** `AdminRefundTabStat` */
export interface RefundTabStat {
  count: number;
  /** 합계 금액 */
  amount: number;
  /** 실패 탭 — 가장 오래 기다린 소비자의 대기 일수 */
  oldestWaitingDays: number | null;
  /** 완료 탭 — 집계 기간(일) */
  days: number | null;
  /** 완료 탭 — 출처별 건수 { PG_AUTO, OPERATOR } */
  byOrigin: Partial<Record<RefundTaskOrigin, number>> | null;
}

/** `AdminRefundSummaryResponse` */
export interface RefundSummary {
  /** 탭별 건수 · 합계 — PENDING · FAILED · DONE (서버 Map) */
  tabs: Partial<Record<RefundTab, RefundTabStat>>;
  /** 사이드바 배지 = 집행 대기 + 실패 */
  badge: number;
  /** 송금 대기 건수 — 집행 대기 탭에 함께 있다 */
  transferPending: number;
  /** 집행 대기 중 PG 취소 금액 = 집행 대기 합계 − 송금 대기 금액(58 계획 5-14) */
  pgCancelAmount: number;
  /** 송금 대기 금액(`transferPending` 건의 합) */
  bankTransferAmount: number;
  /** 묶음별 건수 — 사유 · 브랜드 · 처리한 날 · 검색어가 걸린 값 */
  viewCounts: Record<RefundView, number>;
  /** 처리할 일 전체 — 조건과 상관없다(왼쪽 메뉴 숫자) */
  todoCount: number;
}

// ------------------------------------------------------------------ 상세

export interface RefundOrderRef {
  orderId: number;
  orderNumber: string;
  deliveryGroupId: number;
  subOrderNumber: string | null;
  brandName: string;
}

export interface RefundSourceRef {
  code: RefundTaskSource;
  route: RefundRoute;
  label: string;
  ref: string | null;
  claimId: number | null;
  cancelRequestId: number | null;
  collectionId: number | null;
}

export interface RefundReason {
  code: OperatorRefundReason | null;
  label: string;
  /** 근거 */
  detail: string | null;
  requestedBy: number | null;
  requestedByName: string | null;
  requestedAt: string;
}

/** M1 「취소 대상」 — 원래 결제 · 수단 · PG 거래번호 · 잔액 */
export interface RefundTarget {
  paymentId: string;
  pgTxId: string | null;
  paymentKind: RefundPaymentKind;
  methodLabel: string;
  paymentAmount: number;
  cancelledAmount: number;
  /** 지금 취소 가능 잔액 */
  cancellableAmount: number;
  /** 이번 환불액 */
  amount: number;
  partial: boolean;
  paymentStatus: string;
}

/** M1 「추가 결제」 — 클레임 박스의 재발송비 청구 */
export interface RefundAdditionalPayment {
  chargeId: number;
  type: ClaimChargeType;
  typeLabel: string;
  amount: number;
  status: ClaimChargeStatus;
  statusLabel: string;
  note: string | null;
  claimPaymentId: string | null;
  claimPaymentStatus: string | null;
}

export interface RefundClawback {
  clawbackNumber: string;
  /** PENDING · APPLIED · UNRECOVERABLE */
  status: string;
  statusLabel: string;
  /** 브랜드 측 차감액 — 그 측 행이 없으면 null(이월로 나뉜 행은 서버가 합친다) */
  brandAmount: number | null;
  /** 인플루언서 측 차감액 — 그 측 행이 없으면 null. 12-04 G부터 만들지 않는다(예전 행만) */
  creatorAmount: number | null;
}

/**
 * `AdminRefundExpectedClawback` — 집행하면 생길 차감액(저장 전 예정액).
 * 집행 후 `clawback`과 같은 식이다.
 */
export interface RefundExpectedClawback {
  brandAmount: number;
  creatorAmount: number;
}

export interface RefundSettlement {
  /** BEFORE_SETTLEMENT · SETTLED */
  state: string;
  stateLabel: string;
  settlementNumber: string | null;
  clawback: RefundClawback | null;
  /**
   * M1 「클로백(다음 정산 차감)」 예정액 — 정산 생성 후 ∧ 차감 대상(운영자 사유 ·
   * 운영자 개설 반품 통과) ∧ 차감 행이 아직 없을 때만. 그 밖은 null
   */
  expectedClawback: RefundExpectedClawback | null;
}

/** `AdminRefundAutoRetry` — M2 「자동 재시도 N회 · 실패 · 시각」 */
export interface RefundAutoRetry {
  /** 자동 재시도 횟수 — 최초 자동 집행은 세지 않는다 */
  count: number;
  /** 마지막 시스템 실패 시각 */
  lastAt: string;
  /** 자동 시도가 상한에 닿았다 — 거짓이면 배치가 다시 시도한다 */
  exhausted: boolean;
}

export interface RefundFailureAttempt {
  at: string;
  actorType: string;
  message: string | null;
}

export interface RefundFailure {
  /** 운영자 문장 */
  message: string;
  /** PG 응답 코드 — 상세에만 */
  code: string | null;
  at: string | null;
  /** 시도별 실패 기록 — 오래된순 */
  attempts: Array<RefundFailureAttempt>;
}

export interface RefundExecution {
  executedAt: string;
  executedBy: number | null;
  executedByName: string | null;
  paymentCancelId: number | null;
  pgCancellationId: string | null;
}

export interface RefundHistory {
  at: string;
  type: string;
  label: string;
  actor: string;
  actorName: string | null;
  detail: string | null;
}

/** `AdminRefundDetail` — M1 집행 재확인 · M2 재시도 다이얼로그가 보는 값 전부 */
export interface RefundDetail {
  refundTaskId: number;
  refundNo: string;
  order: RefundOrderRef;
  source: RefundSourceRef;
  origin: RefundTaskOrigin;
  originLabel: string;
  reason: RefundReason | null;
  /** 결제가 없는 주문은 null */
  target: RefundTarget | null;
  additionalPayments: Array<RefundAdditionalPayment>;
  settlement: RefundSettlement;
  status: RefundTaskStatus;
  statusLabel: string;
  attempt: number;
  /** 자동 시도 상한(최초 포함) */
  autoMaxAttempts: number;
  /** PG 자동 환불만 — 운영자 사유 환불 · 아직 실패가 없으면 null */
  autoRetry: RefundAutoRetry | null;
  failure: RefundFailure | null;
  execution: RefundExecution | null;
  executable: boolean;
  voidable: boolean;
  manuallyCompletable: boolean;
  history: Array<RefundHistory>;
  /** 환불 수단 — BANK_TRANSFER면 `transfer`가 있다 */
  method: RefundMethod;
  /** M3 계좌 송금 — 원래 결제액 초과 운임 환급 행만 · 그 밖은 null */
  transfer: RefundTransfer | null;
  /** M1 운임 정산 요약 — 이 환불의 클레임 박스에 운임 정산 행이 있을 때만(58 계획 5-14) · 그 밖은 null */
  freightAdjustment: RefundFreightAdjustment | null;
  /**
   * M3 짝 행 — 같은 환급을 나눈 다른 수단의 환불 행(계좌 송금 행이면 PG 취소 행 · PG 취소 행이면 계좌 송금 행).
   * 나뉘지 않았으면 null
   */
  pairedRefundTaskId: number | null;
  /** 환불 대기로 만든 날 + 3영업일. 계좌 송금은 계좌를 받은 날부터 세고, 받기 전이면 null */
  dueAt: string | null;
  overdue: boolean;
  /** 지연배상금 — 기한 안이면 0. 끝난 환불은 완료일까지 센 값 */
  delayCompensation: number;
  rejection: RefundRejection | null;
  /** 계좌 등록을 다시 알리는 날(yyyy-MM-dd) — 더 보낼 알림이 없으면 null */
  nextNoticeDate?: string | null;
}

/** `AdminRefundFreightAdjustment` — M1 운임 정산 요약(브랜드 정산 「± 운임 정산」과 같은 행) */
export interface RefundFreightAdjustment {
  /** REFUND_CONSUMER(소비자 환급) · CHARGE_CONSUMER(소비자 부담 · 환불액에서 차감) */
  direction: "CHARGE_CONSUMER" | "REFUND_CONSUMER";
  /** 「소비자 환급」 · 「소비자 부담」 */
  directionLabel: string;
  /** 금액 — 환급은 소비자가 낸 운임 + (이의 인용이면) 최초 · 반품 배송비 환원 · 부담은 착불 운임 */
  amount: number;
  /** 원래 결제액을 넘어 계좌 송금으로 간 환불 행 id — 없으면 null */
  bankTransferRefundTaskId: number | null;
}

/** `AdminRefundTransferAccount` — 폼 기본값(소비자가 저장해 둔 환불 계좌 · 원문) */
export interface RefundTransferAccount {
  bankCode: string;
  bankName: string | null;
  accountNumber: string;
  holderName: string;
}

/** `AdminRefundTransferRecord` — 송금 완료 기록(완료 뒤에만) */
export interface RefundTransferRecord {
  bankCode: string;
  bankName: string | null;
  /** 뒤 4자리만 */
  accountNumberMasked: string;
  holderName: string;
  /** 이벤트 시각(UTC) */
  transferredAt: string;
  transferredBy: number;
  transferredByName: string | null;
}

/** `AdminRefundTransfer` — M3. 시스템은 송금하지 않는다 — 운영자가 송금한 뒤 계좌 · 완료를 기록한다 */
export interface RefundTransfer {
  transferable: boolean;
  /** 소비자가 저장해 둔 환불 계좌 — 없으면 null(1:1 문의로 받는다) */
  suggestedAccount: RefundTransferAccount | null;
  /** 이 환급 건으로 소비자가 쓴 1:1 문의(「환불 계좌 안내」) 최신 1건 */
  linkedInquiryId: number | null;
  linkedInquiryNumber?: string | null;
  transferred: RefundTransferRecord | null;
  /** 예금주가 주문한 소비자의 실명과 같은가 — 계좌나 실명이 없으면 null */
  holderMatchesBuyer: boolean | null;
  accountRequest: RefundAccountRequest | null;
  /** 계좌를 받은 날 + 3영업일 — 아직 못 받았으면 null */
  transferDueAt: string | null;
}

/** `AdminRefundAccountRequestInfo` — 소비자에게 환불계좌를 요청한 기록 */
export interface RefundAccountRequest {
  requestedAt: string | null;
  /** 처음 요청은 null */
  reason: RefundAccountReason | null;
  reasonLabel: string | null;
  /** 처음 것을 더해 3번까지 · 7일 간격 */
  noticeCount: number;
  accountReceivedAt: string | null;
}

// ------------------------------------------------------------------ 쓰기

/** `AdminRefundExecuteResponse` — 집행 · 재시도 공용 */
export interface RefundExecuteResponse {
  outcome: RefundExecuteOutcome;
  refund: RefundItem;
}

/** `AdminRefundVoidRequest` — 편입 철회 */
export interface RefundVoidRequest {
  /** 1~300자 */
  reason: string;
}

/**
 * `AdminRefundTransferCompleteRequest` — M3 송금 완료 기록
 * (`POST /v1/admin/refunds/{refundTaskId}/transfer-complete`)
 */
export interface RefundTransferCompleteRequest {
  /** 은행 코드(최대 10) */
  bankCode: string;
  /** 숫자 · 하이픈(최대 30) */
  accountNumber: string;
  /** 예금주(최대 50) — 주문자 실명 확인은 운영자 체크 */
  holderName: string;
  /** 「송금을 완료했습니다」 — true 여야 한다 */
  transferConfirmed: boolean;
}

/** `AdminRefundManualCompleteRequest` — PG 밖에서 이미 돌려준 환불의 기록 */
export interface RefundManualCompleteRequest {
  /** 최대 100자 */
  pgCancellationId?: string | null;
  /** 1~500자 */
  note: string;
}

/** 보낼 계좌 입력 */
export interface TransferDraft {
  bankCode: string;
  accountNumber: string;
  holderName: string;
  /** 은행에서 보냈다고 체크함 */
  isSent: boolean;
}
