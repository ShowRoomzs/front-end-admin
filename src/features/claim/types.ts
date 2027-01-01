import type { BaseParams } from "@/common/types";
import type { RecordMemo } from "@/features/recordMemo/types";

/*
  어드민 반품·교환(06b) — 백엔드 `AdminTransactionDto`(06b 부분)와 그 안에 감싼
  `SellerClaimListItem` · `SellerClaimDetailResponse` · `SellerClaimSummaryResponse`,
  `domain/order/type/Claim*`를 그대로 옮겼다.
  LocalDateTime은 UTC 순간(`…Z`) ISO 문자열이고(기한도 KST로 계산해 UTC로) 표시할 때 `utils/format`이 읽는다.
*/

// ── enum ──────────────────────────────────────────────

/** `ClaimTab` — 파트너 11과 같은 7종 */
export type ClaimTab =
  | "ALL"
  | "COLLECT_WAIT"
  | "COLLECTING"
  | "INSPECTION"
  | "RESHIP"
  | "REJECT_HOLD"
  | "DONE";

/** `ClaimSort` — 없으면 탭 기본 정렬(작업 탭은 단계 진입 오래된순 · 전체·완료는 최신순) */
export type ClaimSort =
  | "REQUESTED_DESC"
  | "REQUESTED_ASC"
  | "ELAPSED_ASC"
  | "DUE_ASC";

export type ClaimType = "RETURN" | "EXCHANGE";

export type ClaimReason =
  | "CHANGE_OF_MIND"
  | "ORDER_MISTAKE"
  | "SIZE_MISMATCH"
  | "DAMAGED_OR_DEFECTIVE"
  | "WRONG_OR_LATE_DELIVERY"
  | "OTHER";

export type ClaimStatus =
  | "PAYMENT_PENDING"
  | "REQUESTED"
  | "COLLECTING"
  | "ARRIVED"
  | "RECEIVED"
  | "REFUND_PENDING"
  | "RESHIP_READY"
  | "RESHIPPING"
  | "REJECT_HOLD"
  | "COMPLETED";

/** `ClaimFeeBearer` — 귀책 */
export type ClaimFeeBearer = "CONSUMER" | "SELLER";

export type ClaimChargeStatus =
  "PENDING" | "PAID" | "DEDUCTED" | "COVERED" | "VOID" | "REFUNDED" | "WAIVED";

export type StoragePhase = "NOTICE_PENDING" | "STORING" | "EXPIRED";

/** `OrderBadgeTone` — 클레임 행은 서버가 전부 NEUTRAL로 내린다(색은 FE가 단계로 고른다) */
export type ClaimTone = "NEUTRAL" | "INFO" | "WARNING" | "SUCCESS" | "DANGER";

export type DeliveryCarrier =
  | "CJ"
  | "EPOST"
  | "HANJIN"
  | "LOTTE"
  | "LOGEN"
  | "KYUNGDONG"
  | "DAESIN"
  | "ILYANG"
  | "CU"
  | "GS25"
  | "HAPDONG"
  | "WOORI"
  | "COUPANG";

/** 반려 사유가 정한다(12-20) — 새 반려는 ART17_1(기간 경과) · ART17_2_2(사용 흔적) · 없음뿐, 나머지는 옛 행 */
export type ClaimRejectLegalBasis =
  "ART17_1" | "ART17_2_1" | "ART17_2_2" | "ART17_2_3" | "ART17_2_5";

/** 재발송 사유 — 서버 타입은 String */
export type ClaimReshipReason = "EXCHANGE" | "REJECT_RETURN";

/** 완료 탭 결과 — 서버 타입은 String */
export type ClaimOutcomeCode =
  | "REFUND_PENDING"
  | "RESHIPPING"
  | "REFUNDED"
  | "EXCHANGED"
  | "REJECTED"
  | "CANCELLED";

// ── 목록 행(SellerClaimListItem) ──────────────────────

export interface ClaimCollection {
  collectionId: number;
  /** 2 이상이면 같은 박스의 클레임이 여럿 */
  size: number;
  leadClaimNumber: string;
  carrier: DeliveryCarrier | null;
  carrierLabel: string | null;
  trackingNumber: string | null;
  lastTrackingLabel: string | null;
  lastTrackingAt: string | null;
  arrivedAt: string | null;
}

export interface ClaimReshipFee {
  amount: number;
  status: ClaimChargeStatus;
  statusLabel: string;
  /** 반려 재발송비 결제 기한(「D-N」 기준일) — 결제가 필요 없거나 판정 중이면 null */
  dueAt: string | null;
}

export interface ClaimStorage {
  noticeCount: number;
  lastNoticeAt: string | null;
  /** 고지 2회 미만이면 null(기한 미정) */
  storageDueAt: string | null;
  phase: StoragePhase;
}

export interface ClaimOutcome {
  code: ClaimOutcomeCode;
  label: string;
  /** 환불 대기 · 재발송 중은 false */
  finalized: boolean;
}

/** 파트너 버튼 — 어드민은 쓰지 않는다 */
export interface ClaimListActions {
  canConfirmReceipt: boolean;
  canInspect: boolean;
  canRegisterReshipment: boolean;
}

export interface ClaimOrderItem {
  productName: string;
  optionName: string | null;
  orderedQuantity: number;
  /** 이 요청에서 신청한 수량 — 신청하지 않은 항목은 0 */
  claimedQuantity: number;
  /** 단가 */
  price: number;
  itemStatusLabel: string;
}

/**
 * `SellerClaimDispute` — 반려 이의. 이의가 있었거나 기한이 멈췄을 때만 내려온다.
 * 멈춤은 박스 단위라 `filed`가 false여도 같은 박스의 다른 건 이의로 `deadlinePaused`가 true일 수 있다.
 */
export interface SellerClaimDispute {
  filed: boolean;
  filedAt: string | null;
  accepted: boolean;
  acceptedAt: string | null;
  /** 재발송비 결제 기한 · 고지 · 보관 기한이 멈췄다 — 그동안 기한 값은 멈추기 전 값이다 */
  deadlinePaused: boolean;
  /** 운영자 판정 — 판정 전 null */
  decision: "ACCEPTED" | "REJECT_KEPT" | null;
  /** 판정 사유 — 소비자에게 간 답변과 같은 글 */
  decisionReason: string | null;
  /** 운영자가 판정한 시각 — 판정 전 null */
  decidedAt: string | null;
  /** 「운영팀」 */
  decidedByLabel: string | null;
}

export interface SellerClaimListItem {
  claimId: number;
  claimNumber: string;
  type: ClaimType;
  typeLabel: string;
  consumerName: string;
  productName: string;
  optionName: string | null;
  exchangeOptionName: string | null;
  /** 「상품 옵션 → 교환 옵션」 */
  productLabel: string;
  /** 재발송·반려 보류 탭의 「보낼 상품·옵션」/「보관 중인 상품」 */
  shipLabel: string | null;
  quantity: number;
  reasonCode: ClaimReason;
  reasonLabel: string;
  consumerAttachmentCount: number;
  openedByOperator: boolean;
  openReason: string | null;
  status: ClaimStatus;
  statusLabel: string;
  stage: ClaimTab;
  statusTone: ClaimTone;
  requestedAt: string;
  stageEnteredAt: string;
  /** 현재 단계 진입부터의 달력일(파트너 기준) — 어드민 「경과」 영업일은 `ClaimListItem.elapsedBusinessDays` */
  elapsedDays: number;
  /** 회수 대기 방치 또는 검수 기한 경과 */
  overdue: boolean;
  collection: ClaimCollection | null;
  receivedAt: string | null;
  inspectDueAt: string | null;
  reshipReason: ClaimReshipReason | null;
  reshipReasonLabel: string | null;
  reshipCarrier: DeliveryCarrier | null;
  reshipCarrierLabel: string | null;
  reshipTrackingNumber: string | null;
  /** 반려 건은 반려 재발송 배송비, 교환은 사유 번복 청구(재발송 배송비 + 착불 운임)가 있으면 그것 · 없으면 선결제분 */
  reshipFee: ClaimReshipFee | null;
  /** 검수 판정 요약(요청 단위) — 판정 전이면 null */
  inspectionResult: ClaimInspectionResult | null;
  /** 「사유 번복」 */
  inspectionResultLabel: string | null;
  rejectReasonLabel: string | null;
  sellerEvidenceCount: number;
  rejectedAt: string | null;
  storage: ClaimStorage | null;
  outcome: ClaimOutcome | null;
  /** 완료 탭 「금액」 — 교환·반려는 null */
  amount: number | null;
  completedAt: string | null;
  actions: ClaimListActions;
  orderItems: Array<ClaimOrderItem>;
  /** 「3개 항목 중 1개 신청」 */
  orderSummary: string;
  dispute: SellerClaimDispute | null;
}

/** `AdminTransactionDto.ClaimListItem` — 파트너 행 + 어드민 전용 열 */
export interface ClaimListItem {
  claim: SellerClaimListItem;
  brandName: string | null;
  feeBearer: ClaimFeeBearer | null;
  feeBearerLabel: string | null;
  faultChangedToSeller: boolean;
  /** 「소비자 이의 접수」 — 반려 보류 중이고 이의 문의가 답변 전 */
  disputeOpen: boolean;
  disputedAt: string | null;
  /** 「경과」 — 현재 단계 진입부터의 영업일(기산일 불산입 · 주말·공휴일 제외) */
  elapsedBusinessDays: number;
  /**
   * 그 단계의 기한 — 회수 송장 · 검수 · 재발송 · 재발송비 결제 또는 보관. 회수 중 · 완료와 이의로 멈춘 건은 null
   */
  stageDueAt: string | null;
  stageOverdue: boolean;
  /** 재발송비를 냈는가 — 낼 돈이 없으면 null */
  feePaid: boolean | null;
  lastMemo: RecordMemo | null;
}

/** `AdminClaimTodo` — 처리할 일 한 줄 */
export interface ClaimTask {
  /** 반려 이의 · 배송비 이의 · 교환 검수 무응답 · 탈퇴 브랜드 검수 */
  kind:
    | "REJECT_DISPUTE"
    | "FREIGHT_DISPUTE"
    | "EXCHANGE_UNANSWERED"
    | "WITHDRAWN_INSPECTION";
  kindLabel: string;
  claimId: number;
  claimNumber: string;
  type: ClaimType;
  orderNumber: string;
  consumerName: string;
  marketId: number;
  brandName: string;
  productLabel: string;
  requestedAt: string;
  dueAt: string;
  overdue: boolean;
  lastMemo: RecordMemo | null;
}

// ── 요약 ──────────────────────────────────────────────

export interface ClaimKpi {
  collectWait: number;
  inspection: number;
  reship: number;
  /** 회수 대기 방치 + 검수 기한 경과 */
  overdue: number;
}

/** `AdminTransactionDto.ClaimSummary` — 보낸 조건 안에서 센다 */
export interface ClaimSummary {
  kpi: ClaimKpi;
  tabCounts: Record<ClaimTab, number>;
  typeCounts: Record<ClaimType, number>;
  /** 반려 이의 미처리 — 사이드바 「반품·교환」 배지 */
  disputeCount: number;
  /** 처리할 일 건수 — 조건과 상관없다 */
  todoCount: number;
}

// ── 상세(SellerClaimDetailResponse + 어드민 열) ───────

export interface ClaimRejection {
  legalBasis: ClaimRejectLegalBasis | null;
  legalBasisLabel: string | null;
  consumerMessage: string | null;
  /** 브랜드 귀책으로 인정했다 */
  faultChangedToSeller: boolean;
  /** 일부 반려로 갈라져 나온 행이면 원래 접수번호 */
  splitFromClaimNumber: string | null;
}

export interface ClaimPurchaseConfirm {
  paused: boolean;
  remainingDays: number | null;
  dueAt: string | null;
}

/** 요청(박스) 단위 환불 예정액 */
export interface ClaimRefund {
  /** 이 항목의 상품 금액(단가 × 신청 수량) */
  itemAmount: number;
  /** 요청의 배송비 차감 합계 = `returnFee` + `initialDeliveryFee` · 요청당 한 번 */
  requestDeduction: number;
  /** 반품 배송비 차감(고정 금액 + 권역 추가비 · 12-22) — 소비자 귀책만 · 고정 금액 도입 전 주문은 0 */
  returnFee: number;
  /** 최초 배송비 차감 — 무료배송 주문의 소비자 귀책만 */
  initialDeliveryFee: number;
  /** 함께 돌려주는 최초 결제 배송비 — 주문의 모든 상품이 취소 · 반품될 때 · 없으면 0 */
  paidDeliveryFeeRefund: number;
  /** 요청의 환불 예정액 — 판정이 끝났으면 확정액 */
  requestExpectedAmount: number;
  /** 서버 산정 근거 — 「상품 금액 − 반품 배송비 − 최초 배송비」 · 「상품 금액(배송비 차감 없음)」 · 「브랜드 부담 사유 — 배송비 차감 없음」 */
  basisLabel: string;
}

export interface ClaimResult {
  reshipDeliveredAt: string | null;
  confirmDueAt: string | null;
  /** RETURNED 반송 완료 · DISPOSED 폐기 */
  rejectionEnd: string | null;
  disposedAt: string | null;
}

export interface ClaimNotice {
  seq: number;
  notifiedAt: string;
  channel: string | null;
}

export interface ClaimHistoryItem {
  eventType: string;
  eventLabel: string;
  actorType: string;
  actorLabel: string;
  detail: string | null;
  occurredAt: string;
}

/** 파트너 버튼 — 어드민은 쓰지 않는다 */
export interface ClaimDetailActions {
  canConfirmReceipt: boolean;
  canPass: boolean;
  canReject: boolean;
  canRegisterReshipment: boolean;
  canUpdateReshipment: boolean;
  /** [사유 번복] 가능(1021 기-17) */
  canOverturn: boolean;
}

/** `ClaimInspectionResult` — 검수 판정(1021 기-17) */
export type ClaimInspectionResult = "PASSED" | "REASON_OVERTURNED" | "REJECTED";

/** `FreightAdjustmentTrigger` — 귀책 변경 운임 정산의 발생 지점(1021 기-93) */
export type FreightAdjustmentTrigger =
  | "REASON_OVERTURNED"
  | "FAULT_TO_SELLER_ON_PASS"
  | "REJECT_WITH_COLLECT"
  | "DISPUTE_ACCEPTED";

/** `FreightAdjustmentDirection` — CHARGE_CONSUMER(소비자 부담 · 정산 +) · REFUND_CONSUMER(소비자 환급 · 정산 −) */
export type FreightAdjustmentDirection = "CHARGE_CONSUMER" | "REFUND_CONSUMER";

/** `FreightSettledVia` — 운임이 소비자와 오간 길 */
export type FreightSettledVia =
  "REFUND_DEDUCTION" | "CHARGE" | "REFUND_ADDITION" | "BANK_TRANSFER";

/** `SellerClaimFreightRow` — 운임 정산 한 행(브랜드 정산 「± 운임 정산」과 같은 행) */
export interface ClaimFreightRow {
  trigger: FreightAdjustmentTrigger;
  /** 「사유 번복」 · 「귀책 변경 · 통과」 · 「반려 · 착불 운임」 · 「이의 인용 · 귀책 변경」 */
  triggerLabel: string;
  direction: FreightAdjustmentDirection;
  /** 착불 운임(정액) — 소비자 청구 */
  collectFreight: number;
  /** 소비자에게 돌려주는 운임 — 고정 금액 도입 전 주문은 선불 운임, 뒤 주문은 사유 번복으로 물렸던 착불 운임 */
  prepaidFreight: number;
  /** 차감했던 최초 배송비 환원 — 표시용(정산 금액에는 들어가지 않는다) */
  initialFeeRestored: number;
  /** 차감했던 반품 배송비 환원 — 표시용(위와 같다 · 12-22) */
  returnFeeRestored: number;
  /** 정산 반영 금액(부호 있음) */
  signedAmount: number;
  settledVia: FreightSettledVia;
}

/** `SellerClaimInspection` — 검수 판정 · 운임 정산(판정 · 운임 행 · 자동 입고가 있을 때만) */
export interface ClaimInspection {
  result: ClaimInspectionResult | null;
  /** 「검수 통과」 · 「사유 번복」 · 「검수 반려」 */
  resultLabel: string | null;
  /** 사유 번복 설명 — 소비자에게 그대로 보인다 */
  explanation: string | null;
  /** 시스템이 입고 처리했다 — 2026-11-10에 없어진 기능이라 그 전 건만 true */
  autoReceived: boolean;
  /** 교환 사유 번복 결제 금액(재발송 배송비 + 착불 운임) */
  overturnFee: number | null;
  freight: Array<ClaimFreightRow>;
}

/** `SellerClaimFreightPreview` — 판정 전 운임 미리보기(파트너 B2b · B1r · M1 금액 줄과 같은 출처) */
export interface ClaimFreightPreview {
  /** 기본 배송비(편도 · 주문 시점) */
  baseDeliveryFee: number;
  /** 결제 시점 권역 추가비(제주 · 도서산간) */
  regionSurcharge: number;
  /** 재발송 배송비(편도 + 권역 추가비) */
  reshipFee: number;
  /** 착불 회수 운임(정액 · 권역 추가비 포함) */
  collectFreight: number;
  /** 브랜드 귀책으로 바꾸면 돌려줄 선불 운임 — 고정 금액 도입 전 주문만 · 착불 주문은 0 */
  prepaidFreight: number;
  /** 원래 결제액 — 결제가 없는 주문이면 null */
  originalPaidAmount: number | null;
  /** PG로 더 돌려줄 수 있는 금액(취소 가능 잔액 − 집행 대기 환불) — 결제가 없는 주문이면 null */
  pgRefundableAmount: number | null;
}

/** `SellerClaimSameBox` — 같은 박스로 함께 회수한 다른 신청 */
export interface ClaimSameBox {
  claimId: number;
  claimNumber: string;
  productName: string;
  optionName: string | null;
  quantity: number;
  status: ClaimStatus;
  statusLabel: string;
}

export interface SellerClaimDetail {
  summary: SellerClaimListItem;
  orderNumber: string;
  /** 하위주문 id */
  deliveryGroupId: number;
  /** 마스킹된 값 */
  consumerPhone: string | null;
  reasonDetail: string | null;
  /** 교환만 — [호환 · 1릴리스 뒤 제거] `reshipFeeCharged`와 같은 값 */
  exchangeFeeCharged: boolean | null;
  /** 교환 재발송 배송비 청구 여부(기-18 개명 · 구 `exchangeFeeCharged`) — 교환만 */
  reshipFeeCharged: boolean | null;
  /** 검수 판정 · 운임 정산(기-17 · 기-93) — 판정이 기록됐거나 운임 정산 행이 있을 때만 */
  inspection: ClaimInspection | null;
  /** 판정 전 운임 미리보기(58 계획 5-4) — 판정 전 단계(요청 · 회수 중 · 도착 · 검수 대기)만 */
  freightPreview: ClaimFreightPreview | null;
  /** 같은 박스의 다른 신청(자기 제외) — 없으면 빈 배열 */
  sameBoxClaims: Array<ClaimSameBox>;
  /** 반품만 */
  refund: ClaimRefund | null;
  consumerAttachments: Array<string>;
  sellerEvidences: Array<string>;
  rejectDetail: string | null;
  rejection: ClaimRejection | null;
  purchaseConfirm: ClaimPurchaseConfirm | null;
  result: ClaimResult | null;
  notices: Array<ClaimNotice>;
  /** 최신순 */
  history: Array<ClaimHistoryItem>;
  actions: ClaimDetailActions;
}

export interface ClaimInspectNotice {
  count: number;
  lastAt: string | null;
}

export interface ClaimDispute {
  inquiryId: number;
  inquiryNumber?: string;
  content: string;
  imageUrls: Array<string>;
  createdAt: string;
  answered: boolean;
  answeredAt: string | null;
  /** 판정 기한 — 이의를 낸 날 + 3영업일 */
  dueAt: string;
  overdue: boolean;
}

/**
 * `AdminTransactionDto.LegalDeadline` — 전자상거래법 제17조③ 법정 청약철회 기한.
 * 날짜는 LocalDate(「2026-08-27」)다.
 */
export interface ClaimLegalDeadline {
  /** 공급일 — 하위주문 배송완료일 */
  suppliedOn: string;
  /** 공급일 + 3개월 */
  supplyDeadline: string;
  /** 하자 인지일 — B6 개설 때 운영자 입력(선택) */
  noticedOn: string | null;
  /** 인지일 + 30일 — 인지일이 없으면 null */
  noticeDeadline: string | null;
  /** 적용 기한 — 둘 중 이른 날(인지일이 없으면 공급 기준) */
  appliedDeadline: string;
}

/** `AdminTransactionDto.ClaimSettlement` — 그 하위주문이 들어간 정산 */
export interface ClaimSettlement {
  settlementNumber: string;
  /** REVIEWING · ADJUSTING · PAYOUT_SCHEDULED · PAID · PAYOUT_FAILED */
  status: string;
  statusLabel: string;
  /** 정산 확정 시각 — 확정 전 null */
  confirmedAt: string | null;
  /** 검수 통과 시 다음 정산에서 차감 — 반품이고 검수 판정 전일 때만 참 */
  deductOnPass: boolean;
}

/** `AdminTransactionDto.ClaimDetail` */
export interface ClaimDetail {
  claim: SellerClaimDetail;
  /** 「주문 상세 열기」 — 주문 조회 `?orderId=` */
  orderId: number;
  /** 하위주문 */
  deliveryGroupId: number;
  brandName: string;
  feeBearer: ClaimFeeBearer;
  feeBearerLabel: string;
  /** B2 반려 이의 인용 가능 */
  canAcceptDispute: boolean;
  /** 인용 환불액 — 서버 계산 · 수정 불가 */
  disputeRefundAmount: number | null;
  /** 검수 무응답 운영자 환불 가능 — 반품은 기한이 지나면 자동 승인되므로 사실상 교환만 */
  canRefundUnanswered: boolean;
  unansweredRefundAmount: number | null;
  dispute: ClaimDispute | null;
  inspectNotice: ClaimInspectNotice;
  /** 검수 기한 N영업일 초과 — 검수 대기이고 기한이 지났을 때만 */
  inspectOverdueBusinessDays: number | null;
  /** B4 법정 청약철회 기한 — 운영자가 대신 연 클레임만 */
  legalDeadline: ClaimLegalDeadline | null;
  /** B4 정산 반영 — 정산 생성 전이면 null */
  settlement: ClaimSettlement | null;
  /**
   * 배송비 차감 근거(보조줄 · 58 계획 5-13) — 이 박스에서 배송비를 뺐을 때만. 서버 문장(「반품 배송비 3,000원
   * 차감(소비자 귀책 반품 · 착불 회수) · 무료배송 기준 50,000원 미만이 되어 최초 배송비 3,000원 차감(…)」) · 그 밖은 null
   */
  deductionReason: string | null;
  /**
   * B2 인용하면 생길 운임 환급 예정액(58 계획 5-13) — 인용할 수 있을 때만(`canAcceptDispute`) · 그 밖은 null.
   * 인용 환불액(`disputeRefundAmount`)과 따로 운임 환급으로 나간다(원래 결제액을 넘으면 운영자 계좌 송금).
   * 인용 뒤에는 `claim.inspection.freight`에 실제 행이 생긴다.
   */
  disputePreview: ClaimDisputePreview | null;
  /**
   * 통과분 상품 금액(어-14 · 5d6789ec) — 같은 요청(회수 묶음)에서 반려되지 않은 항목의 단가 × 수량 합.
   * 반품만 · 검수 전이면 null
   */
  passedGoodsAmount: number | null;
  /** 요청 단위 환불 집행 시각(어-14) — 검수 통과 환불이 집행된 시각 · 집행 전 · 환불 없음이면 null */
  refundExecutedAt: string | null;
}

/** `AdminClaimDisputePreview` — B2 인용 전 운임 환급 예정액 */
export interface ClaimDisputePreview {
  /** 운임 환급 — 귀책이 브랜드로 바뀌어 소비자가 낸 반품 운임을 돌려준다. 착불로 보낸 주문 · 이미 브랜드 귀책이면 0 */
  prepaidFreightRefund: number;
  /** 차감했던 최초 배송비 환원 — 통과분 환불에서 실제로 뺐을 때만 */
  initialFeeRestored: number;
  /** 차감했던 반품 배송비(고정 금액 · 12-22) 환원 — 통과분 환불에서 실제로 뺐을 때만 */
  returnFeeRestored: number;
  /** 합계 */
  total: number;
}

// ── 운영자 조치 ───────────────────────────────────────

/** `DisputeAcceptRequest` · `ClaimRefundRequest` — 금액은 받지 않는다(서버 계산) */
export interface ClaimActionRequest {
  /** 근거 — 필수 · 500자 */
  detail: string;
}

/** `DisputeKeepRequest` — 사유가 소비자 문의의 답변이 된다 */
export interface ClaimDisputeKeepRequest {
  /** 필수 · 500자 */
  reason: string;
}

/** 지금 고를 수 있는 반려 사유(`ClaimRejectReason`) */
export type ClaimRejectReason =
  | "USED"
  | "PRODUCT_MISMATCH"
  | "PERIOD_EXPIRED"
  | "ETC";

/** 탈퇴한 브랜드 대신 하는 검수 — 아직 내지 않은 값 */
export interface InspectDraft {
  result: "PASS" | "REJECT" | null;
  reasonCode: "" | ClaimRejectReason;
  photos: Array<File>;
  message: string;
}

/** `SellerClaimRejectRequest` — 탈퇴한 브랜드 대신 운영자가 반려할 때. 수량을 비우면 전부 반려 */
export interface ClaimRejectRequest {
  reasonCode: ClaimRejectReason;
  /** 브랜드 · 어드민 기록용 */
  detail: string;
  /** 소비자에게 그대로 보낸다 */
  consumerMessage: string;
  /** 1장 이상 5장 이하 */
  evidenceImageUrls: Array<string>;
}

/** `DisputeAcceptResponse` — 두 조치가 같은 응답을 쓴다 */
export interface ClaimActionResponse {
  refundTaskId: number | null;
  /** 환불 관리 검색어 「RFD-918」 */
  refundNo: string;
  amount: number;
}

// ── 화면 조건 ─────────────────────────────────────────

/** 맨 위 글자 줄 — 처리할 일과 서버 탭 7가지 */
export type ClaimListTab = "TASK" | ClaimTab;

/** 신청일 — 완료 · 전체에만 있다 */
export type ClaimPeriod = "WEEK" | "MONTH" | "QUARTER" | "YEAR";

/** 주소창에 남는 목록 조건 — 비어 있으면 들어온 경로에 맞춰 채운다 */
export interface ClaimListParams extends BaseParams {
  tab: string;
  type: string;
  reason: string;
  marketId: string;
  period: string;
  sort: string;
  keyword: string;
  /** 소비자 상세(13)에서 넘어온 진입 — 그 소비자의 신청만 */
  userId: string;
  /** 진행 중(끝나기 전) 신청만 — 소비자 상세 진입 전용("true" | "") */
  openOnly: string;
  /** 기한이 지난 것만("true" | "") — 회수 중 · 입고·검수 · 재발송 */
  overdue: string;
  /** 옛 주소 `?claimId=` — 상세로 보낸다 */
  claimId: string;
}

/** 바로잡은 목록 조건 */
export interface ClaimListState {
  tab: ClaimListTab;
  type: "" | ClaimType;
  reason: "" | ClaimReason;
  marketId: string;
  period: ClaimPeriod;
  sort: ClaimSort;
  keyword: string;
  userId: string;
  openOnly: boolean;
  overdue: boolean;
  page: number;
  size: number;
}

/** `GET /admin/claims/summary` 조건 */
export type ClaimSummaryQuery = Pick<
  ClaimListQuery,
  "marketId" | "types" | "reason" | "from"
>;

/** 서버로 보내는 목록 조건(`GET /admin/claims`) */
export interface ClaimListQuery {
  tab: ClaimTab;
  /** 56 C1 — 소비자 상세 진입 */
  userId?: number;
  openOnly?: boolean;
  /** 브랜드 상세 진입 */
  marketId?: number;
  types?: Array<ClaimType>;
  reason?: ClaimReason;
  from?: string;
  /** 한 칸 검색 — 있으면 나머지 조건을 무시하고 전체에서 찾는다 */
  q?: string;
  sort?: ClaimSort;
  page: number;
  size: number;
}
