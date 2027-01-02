import type { PageInfo, PageParams } from "@/common/types/page";
import type { RecordMemo } from "@/features/recordMemo/types";

/*
  어드민 정산 관리 — 공구 정산(ui-admin-07a · 07b). 서버 `/v1/admin/settlements`.

  이름 · enum · nullable은 백엔드 `AdminSettlementDto`(api/admin/settlement/dto)와 도메인 enum
  (domain/settlement/type)을 그대로 따른다. 금액은 원 단위 정수, 날짜(LocalDate)는 KST 날짜
  `2026-08-31`, 시각(LocalDateTime)은 UTC 순간 `2026-08-31T00:02:00Z`(기한 포함 · 백엔드 58 계획 3-2),
  요율(BigDecimal)은 숫자다(0.03 = 3% · 명세 항목의 `rewardRate`만 퍼센트 값 10.0).
*/

// ── 도메인 enum ──────────────────────────────────────

/** SettlementStatus — 분배 실패는 어드민만 본다(수취자 화면은 지급 완료로 접는다) */
export type SettlementStatus =
  | "REVIEWING"
  | "ADJUSTING"
  | "PAYOUT_SCHEDULED"
  | "PAID"
  | "PAYOUT_FAILED";

/** SettlementTone — 배지 색은 서버 enum 한 곳이 정한다 */
export type SettlementTone =
  | "NEUTRAL"
  | "INFO"
  | "WARNING"
  | "SUCCESS"
  | "DANGER";

/** 화면 조각(StlBadge · 이력 점)이 쓰는 색 — 서버 톤과 같은 집합 */
export type Tone = SettlementTone;

export type CreatorBusinessType = "INDIVIDUAL" | "BUSINESS";

/** PayoutStatus */
export type PayoutStatus =
  | "WAITING"
  | "HELD"
  | "BLOCKED"
  | "SCHEDULED"
  | "REQUESTED"
  | "PAID"
  | "FAILED"
  | "NOT_APPLICABLE";

/** SettlementPayee — PG 수수료는 행이 아니라 금액 칸이다 */
export type SettlementPayee = "BRAND" | "CREATOR" | "PLATFORM";

export type SettlementItemStatus =
  | "CONFIRMED"
  | "PARTIAL_RETURNED"
  | "RETURNED"
  | "CANCELLED"
  | "DELIVERY_EXCEPTION";

export type SettlementEventType =
  | "CREATED"
  | "ADJUSTMENT_REQUESTED"
  | "ADJUSTMENT_COUNTERED"
  | "ADJUSTMENT_REJECTED"
  | "ADJUSTMENT_ACCEPTED"
  | "ADJUSTMENT_DEADLINE_NOTICED"
  | "ADJUSTMENT_EXPIRED"
  | "ADJUSTMENT_WITHDRAWN"
  | "AUTO_CONFIRMED"
  | "CONFIRMED_BY_AGREEMENT"
  | "CONFIRMED_BY_EXPIRY"
  | "CONFIRMED_BY_WITHDRAWAL"
  | "TAX_INVOICE_REQUESTED"
  | "TAX_INVOICE_SUBMITTED"
  | "TAX_INVOICE_VERIFIED"
  | "TAX_INVOICE_REJECTED"
  | "BRAND_INVOICE_ISSUED"
  | "PAYOUT_REQUESTED"
  | "PAYOUT_PAID"
  | "PAYOUT_FAILED"
  | "PAYOUT_RETRIED"
  | "PAYOUT_DEFERRED"
  | "PAYOUT_BLOCKED"
  | "PAYOUT_HOLD_RELEASED"
  | "PAYOUT_CHECK_REQUIRED"
  | "WITHHOLDING_RECEIPT_GENERATED"
  | "WITHHOLDING_RECEIPT_SKIPPED"
  | "CLAWBACK_REGISTERED"
  | "CLAWBACK_APPLIED"
  | "CLAWBACK_UNRECOVERABLE"
  | "RECALCULATED"
  | "CASH_RECEIPT_SUBMITTED";

export type SettlementActorType =
  | "SYSTEM"
  | "PG"
  | "ADMIN"
  | "SELLER"
  | "CREATOR";

/** WITHDRAWN = 조정 요청 철회 → 원래 금액(1021 기-14) */
export type SettlementConfirmReason =
  | "AUTO"
  | "AGREED"
  | "EXPIRED"
  | "WITHDRAWN";

/** TaxDocumentType */
export type TaxDocumentType =
  | "WITHHOLDING_RECEIPT"
  | "CREATOR_TAX_INVOICE"
  /** 간이과세자(세금계산서 발급 불가) 지출증빙용 현금영수증(12-10) — 브랜드가 확인 · 2영업일 자동 확인 */
  | "CREATOR_CASH_RECEIPT"
  | "BRAND_TAX_INVOICE"
  | "BRAND_TAX_INVOICE_CREDIT";

/** TaxDocumentStatus — 유형마다 쓰는 부분집합이 다르다 */
export type TaxDocumentStatus =
  | "PENDING_INPUT"
  | "SUBMITTED"
  | "VERIFIED"
  | "REJECTED"
  | "PENDING_ISSUE"
  | "ISSUED"
  | "GENERATED";

/** ClawbackStatus — 이월 중이면 PENDING */
export type ClawbackStatus =
  | "PENDING"
  | "APPLIED"
  /** 청구 전 — 탈퇴해 뺄 다음 정산이 없다 */
  | "UNRECOVERABLE"
  /** 입금 대기 */
  | "CLAIMED"
  /** 입금 완료 */
  | "RECOVERED";

/**
 * 차감 탭 행의 측별 상태 — 저장된 차감 3종 + 재계산 가상 행(1021 기-13 · 서버 `AdminClawbackRows`).
 * 확인 기간 중 환불은 차감이 아니라 「재계산 → 확인 기간 재시작」이지만 같은 탭에 보인다.
 */
export type ClawbackRowStatus = ClawbackStatus | "RECALCULATED";

// ── 목록 · 요약(7-1 ~ 7-3) ───────────────────────────

/**
 * AdminSettlementTab — 정산 탭 4개는 정산 1건이 행, 증빙 · 현금영수증 미제출 · 차감은 문서 · 미제출 · 차감
 * 1건이 행이다.
 */
export type SettlementTab =
  | "ALL"
  | "REVIEWING"
  | "ADJUSTING"
  | "PAYOUT_FAILED"
  | "EVIDENCE"
  /** 제출 기한이 지나도록 현금영수증을 한 번도 올리지 않은 건(12.22 S-4 ⑦) */
  | "CASH_RECEIPT_OVERDUE"
  | "CLAWBACK";

/**
 * AdminSettlementSort — 전체 탭은 일정 · 거래액, 증빙 탭은 `EVIDENCE_TYPE`(「항목별」 · 어-24)만 고른다.
 * 상태 · 차감 탭은 서버 고정 정렬이다. 증빙 탭 기본(기한 이른순)은 sort를 보내지 않는다.
 */
export type SettlementSort = "SCHEDULE_DESC" | "SALES_DESC" | "EVIDENCE_TYPE";

export interface SettlementListParams extends PageParams {
  tab: SettlementTab;
  keyword: string;
  /** 고정 정렬 탭이면 빈 문자열(보내지 않는다) */
  sort: SettlementSort | "";
  /**
   * 브랜드(마켓) ID — 브랜드 상세 칩이 `?marketId=`로 넘긴다(백엔드 58 계획 5-31). 주소 값이라 문자열 ·
   * 없으면 빈 문자열. 서버는 정산 탭 · 현금영수증 미제출 탭에만 걸고 증빙 · 차감 탭은 전체를 준다.
   */
  marketId: string;
  /**
   * 인플루언서 ID — 인플루언서 상세 「정산 관리에서 보기」가 `?creatorId=`로 넘긴다(2026-11-15 백엔드 반영).
   * `marketId`와 같이 주소 값 문자열 · 없으면 빈 문자열이고, 서버는 같은 탭에만 건다.
   */
  creatorId: string;
}

export type ScheduleKind =
  | "REVIEW_DUE"
  | "AGREEMENT_DUE"
  | "PAYOUT_DUE"
  | "PAID_AT"
  | "FAILED_AT";

/** AdminSettlementListItem */
export interface SettlementListItem {
  settlementId: number;
  settlementNumber: string;
  groupBuyId: number;
  groupBuyTitle: string;
  marketId: number;
  brandName: string;
  creatorId: number;
  showroomName: string;
  creatorBusinessType: CreatorBusinessType;
  periodStartAt: string;
  periodEndAt: string;
  confirmedSalesAmount: number;
  brandPayoutAmount: number;
  creatorPayoutAmount: number;
  status: SettlementStatus;
  statusLabel: string;
  statusTone: SettlementTone;
  /** 「일정」 열 — 상태별 다음 날짜 */
  scheduleAt: string | null;
  scheduleKind: ScheduleKind;
}

/** AdminSettlementFooter — 전체 탭만 · 지급 예정 · 지급 완료 · 분배 실패만 합산 */
export interface SettlementFooter {
  count: number;
  confirmedSalesAmount: number;
  brandPayoutAmount: number;
  pgFeeAmount: number;
  creatorPayoutAmount: number;
  withholdingAmount: number;
  creatorVatAmount: number;
  rewardVatAmount: number;
  platformFeeAmount: number;
}

/** AdminSettlementToolbar — 값이 있는 칸만 내려온다(NON_NULL) */
export interface SettlementToolbar {
  /** [조정 협의] 보류 합계 = 확정 거래액 합 */
  heldAmount?: number;
  /** [조정 협의] 가장 이른 합의 기한 */
  earliestDeadlineAt?: string;
  /** [분배 실패] 미지급 합계 */
  undeliveredAmount?: number;
  /** [분배 실패] 「인플루언서 2 · 브랜드 1」 */
  failedPayeeLabel?: string;
  /** [분배 실패] 수취자별 실패 건수(C11 · 5d6789ec) — failedPayeeLabel의 구조값 · 실패 없는 수취자는 빠진다 */
  failedPayeeCounts?: Partial<Record<SettlementPayee, number>>;
  /** [분배 실패] 최장 경과일 */
  elapsedDays?: number;
  /** [증빙 · 현금영수증 미제출 · 차감] 건수 */
  count?: number;
  /** [증빙] 운영자 조치 필요(확인 대기 + 발행 대기) */
  operatorActionCount?: number;
  /** [증빙] 대조 대기 — 인플루언서 세금계산서 확인 대기(어-24) */
  verifyPendingCount?: number;
  /** [증빙] 발행 대기 — 브랜드 세금계산서 발행 대기(어-24) */
  issuePendingCount?: number;
  /** [증빙] 지급을 막는 문서 수 */
  payoutBlockedCount?: number;
  /** [차감] 미회수 건수 */
  unrecoverableCount?: number;
  /** [차감] 미회수 금액 */
  unrecoverableAmount?: number;
}

/** AdminSettlementListResponse<T> */
export interface SettlementListResponse<T> {
  content: Array<T>;
  pageInfo: PageInfo;
  footer: SettlementFooter | null;
  toolbar: SettlementToolbar | null;
}

/**
 * AdminSettlementEvidenceItem — 행 = 문서 1건 · 처리 끝(확인 · 발행 · 생성 완료)은 빠진다.
 */
export interface EvidenceListItem {
  documentId: number;
  settlementId: number;
  settlementNumber: string;
  groupBuyTitle: string;
  /** 인플루언서 건은 쇼룸명 · 브랜드 건은 브랜드명 */
  counterpartyName: string;
  creatorBusinessType: CreatorBusinessType;
  type: TaxDocumentType;
  typeLabel: string;
  direction: string;
  inputAt: string | null;
  dueAt: string | null;
  status: TaxDocumentStatus;
  statusLabel: string;
  payoutImpact: "BLOCKING" | "NONE";
  /** 현금영수증 미제출 — 기한이 지나도록 한 번도 올리지 않았다(statusLabel 「미제출」 · status는 PENDING_INPUT) */
  submitOverdue: boolean;
}

/**
 * AdminSettlementCashReceiptOverdueItem — 현금영수증 미제출 탭 행 = 미제출 1건 · 오래 지난 순.
 * 인플루언서가 파일을 올리면 빠진다. 연락처는 인플루언서 상세에서 본다. 날짜는 KST 날짜(LocalDate)다.
 */
export interface CashReceiptOverdueItem {
  documentId: number;
  settlementId: number;
  settlementNumber: string;
  groupBuyId: number;
  groupBuyTitle: string;
  marketId: number;
  brandName: string;
  creatorId: number;
  showroomName: string;
  /** 현금영수증 금액 = 리워드 전액 */
  amount: number;
  /** 인플루언서 몫 입금일 */
  paidDate: string | null;
  submitDueDate: string;
  /** 지난 일수 — 기한 다음 날이 1 */
  overdueDays: number;
}

/**
 * AdminSettlementClawbackItem — 행 = 차감 번호 1건(측별 행을 한 줄로).
 * 재계산 가상 행은 차감번호 「—」 · 측별 상태 RECALCULATED · 금액 0 · reasonLabel = 이력 문장이다.
 */
export interface ClawbackListItem {
  clawbackNumber: string;
  originSettlementId: number;
  originSettlementNumber: string | null;
  orderNumber: string | null;
  productName: string | null;
  brandName: string | null;
  showroomName: string | null;
  reasonLabel: string;
  refundAmount: number;
  brandAmount: number;
  creatorAmount: number;
  brandStatus: ClawbackRowStatus | null;
  brandStatusLabel: string | null;
  creatorStatus: ClawbackRowStatus | null;
  creatorStatusLabel: string | null;
  appliedSettlementNumber: string | null;
  unrecoverableReasonLabel: string | null;
  createdAt: string;
  /** 탈퇴한 브랜드에게 청구한 날(yyyy-MM-dd) */
  claimedOn?: string | null;
  claimMethod?: string | null;
  /** 입금이 없으면 처리할 일로 다시 나오는 날 */
  recheckOn?: string | null;
}

/** AdminSettlementSummary */
export interface SettlementSummary {
  /** ALL · REVIEWING · ADJUSTING · PAYOUT_FAILED · EVIDENCE · CASH_RECEIPT_OVERDUE · CLAWBACK */
  tabCounts: Record<string, number>;
  /** GNB 배지 = 분배 실패 + 차감 미회수 + 증빙 확인 대기 · 발행 대기(현금영수증 미제출은 세지 않는다) */
  gnbBadge: number;
}

// ── 상세(7-4) ────────────────────────────────────────

export interface AmountCount {
  amount: number;
  count: number;
}

export interface RateAmount {
  rate: number;
  amount: number;
}

/** AdminSettlementReshipFee — + 재발송비 · 건수를 청구 종류별로 나눈다(백엔드 58 계획 5-16) */
export interface ReshipFee {
  amount: number;
  /** 합계 건수 */
  count: number;
  /** 교환 재발송(교환 요청 때 결제) */
  exchangeCount: number;
  /** 반려 재발송 */
  rejectCount: number;
  /** 사유 번복 재발송 */
  overturnCount: number;
}

/** CHARGE_CONSUMER(소비자 부담 · +) · REFUND_CONSUMER(소비자 환급 · −) */
export type FreightDirection = "CHARGE_CONSUMER" | "REFUND_CONSUMER";

/** AdminSettlementFreightItem — 클레임별 운임 정산 줄 */
export interface FreightItem {
  /** 접수번호 — 요청 단위 행이면 null */
  claimNumber: string | null;
  direction: FreightDirection;
  /** 부호 있음 */
  amount: number;
}

/** AdminSettlementFreightAdjustment — ± 운임 정산(1021 기-93) · 부호 있는 합 + 클레임별 줄(58 계획 5-17) */
export interface FreightAdjustment {
  /** 부호 있음(− 소비자→브랜드 귀책 환급 · + 브랜드→소비자 귀책 회수) */
  amount: number;
  count: number;
  items: Array<FreightItem>;
}

export interface SettlementOverview {
  groupBuyId: number;
  groupBuyNumber: string;
  groupBuyTitle: string;
  contractId: number;
  marketId: number;
  brandName: string;
  creatorId: number;
  showroomName: string;
  creatorBusinessType: CreatorBusinessType;
  periodStartAt: string;
  periodEndAt: string;
  ordersClosedAt: string;
  createdAt: string;
  orderCount: number;
  closedCount: number;
}

export interface SettlementStage {
  current: "REVIEW" | "ADJUSTMENT" | "CONFIRMED" | "PAID";
  /** 조정 없이 확정 — 「조정」 칸을 건너뜀으로 */
  adjustmentSkipped: boolean;
}

/** AdminSettlementPgFee — 요율이 PG 계약 확정 전이면 provisional(어-19 · 「잠정」) */
export interface PgFee extends RateAmount {
  provisional?: boolean;
}

/** AdminSettlementPlatformFee — 정상 요율(베타 종료 후 · 파트너 「정상 2%」와 같은 값 · 어-19) */
export interface PlatformFee extends RateAmount {
  normalRate?: number | null;
}

export interface BrandAxis {
  grossOrderAmount: number;
  cancel: AmountCount;
  /** 서버 JSON 키가 `return`이다(@JsonProperty) */
  return: AmountCount;
  deliveryException: AmountCount;
  confirmedSalesAmount: number;
  pgFee: PgFee;
  platformFee: PlatformFee;
  /** 원래 리워드 — rewardAmount와 다르면 합의로 바뀐 것 */
  originalRewardAmount: number;
  rewardAmount: number;
  rewardVat: RateAmount;
  /** 재발송비(소비자 결제분) — 교환 · 반려 · 번복 재발송 합산(기-18 「+ 재발송비」 한 줄) */
  reshipFee: ReshipFee;
  /** 배송비(소비자 결제분) — 확정 거래액에서 뺀 배송비를 되돌린다(기-19) */
  consumerDeliveryFee: number;
  /** + 반품 시 차감한 배송비 — 무료배송 주문의 최초 배송비 + 반품 배송비(고정 금액 · 12-22) · 소비자 귀책 */
  returnDeductionFee: AmountCount;
  /** ± 운임 정산(1021 기-93) */
  freightAdjustment: FreightAdjustment;
  payoutBeforeClawback: number;
  clawbackAmount: number;
  payoutAmount: number;
  /** 원천세로 낼 돈 — 비사업자 인플루언서에게서 뗀 세금. 브랜드가 신고 · 납부해 함께 보낸다 */
  withholdingAmount: number;
  /** 브랜드에게 보낼 금액 = 브랜드 몫 + 원천세로 낼 돈 */
  depositAmount: number;
}

export interface CreatorAxis {
  businessType: CreatorBusinessType;
  rewardAmount: number;
  /**
   * 이전 회차 리워드 차감 — 12-04 G(251a4e5f)부터 리워드는 차감하지 않아 새 정산은 0이다.
   * 그 전에 반영된 회차만 값이 있다.
   */
  clawbackAmount: number;
  /** 비사업자만 — 사업자는 null */
  withholding: {
    amount: number;
    incomeRate: number;
    localRate: number;
    incomeTaxAmount: number;
    localTaxAmount: number;
  } | null;
  vatAmount: number;
  payoutAmount: number;
  /** 증빙 유형 — 확정일의 과세유형으로 정한다 */
  evidenceType: "WITHHOLDING" | "TAX_INVOICE" | "CASH_RECEIPT" | null;
}

export interface Breakdown {
  brand: BrandAxis;
  creator: CreatorAxis;
  platformShareAmount: number;
  /**
   * 리워드율 표기(기-11 · 58 계획 5-18) — 계약 상품의 율이 하나면 「10%」, 여럿이면 「상품별」.
   * 1개당 금액으로 정한 계약은 null이고 화면이 「1개당 리워드 × 확정 수량」을 적는다(AJ-70).
   */
  rewardRateLabel: string | null;
  /** 1개당 금액으로 서명한 계약의 정산만 — 옵션마다 한 줄 */
  unitRewards?: Array<{
    productName: string;
    optionName: string | null;
    unitReward: number;
    quantity: number;
  }>;
}

export interface AppliedClawback {
  clawbackNumber: string;
  originSettlementNumber: string | null;
  orderNumber: string | null;
  productName: string | null;
  reasonLabel: string;
  brandAmount: number;
  /** 리워드 차감 — 12-04 G부터 만들지 않는다(예전 반영분만 값이 있다) */
  creatorAmount: number;
}

export interface AdjustmentProposal {
  proposalId: number;
  seq: number;
  proposerType: "SELLER" | "CREATOR";
  proposerName: string;
  proposedAt: string;
  rewardAmount: number;
  reason: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED" | "CLOSED";
  statusLabel: string;
  respondedAt: string | null;
  /** 이 금액으로 확정했다면 */
  preview: { creatorNetAmount: number; brandPayoutAmount: number };
}

export type AdjustmentStatus = "OPEN" | "AGREED" | "EXPIRED" | "WITHDRAWN";

export interface Adjustment {
  adjustmentId: number;
  /** 20b 이슈 스레드 — `/monitoring/threads?threadId=`로 연다(없으면 링크를 그리지 않는다) */
  threadId: number | null;
  /** WITHDRAWN = 요청자 철회 · 원래 금액으로 확정(1021 기-14) */
  status: AdjustmentStatus;
  statusLabel: string;
  requesterType: "SELLER" | "CREATOR";
  openedAt: string;
  deadlineAt: string;
  remainingBusinessDays: number | null;
  originalRewardAmount: number;
  maxRewardAmount: number;
  agreedRewardAmount: number | null;
  finalRewardAmount: number | null;
  closedAt: string | null;
  proposals: Array<AdjustmentProposal>;
}

export interface Payout {
  payoutId: number;
  payee: SettlementPayee;
  payeeLabel: string;
  payeeName: string;
  amount: number;
  bankName: string | null;
  /** 계좌 전체(어드민 기본정보 정책) */
  accountNumber: string | null;
  accountHolder: string | null;
  accountSource: "SNAPSHOT" | "CURRENT_PROFILE" | "NONE";
  status: PayoutStatus;
  statusLabel: string;
  statusTone: SettlementTone;
  dueDate: string | null;
  requestedAt: string | null;
  paidAt: string | null;
  failedAt: string | null;
  failCode: string | null;
  failReason: string | null;
  pgReference: string | null;
  /** 재분배 횟수 */
  attempt: number;
  /**
   * 회원 정보의 현재 계좌(어-21) — 재분배 「회원 정보의 갱신된 계좌」의 대상. 플랫폼 행 · 등록 계좌 없음이면 null
   */
  currentProfileAccount?: ProfileAccount | null;
}

/** AdminSettlementProfileAccount — 번호는 뒤 4자리만 온다(`privacy-unmask`로 연 10분 동안만 전부) */
export interface ProfileAccount {
  bankName: string | null;
  accountNumber: string | null;
  accountHolder: string | null;
}

export interface Payouts {
  rows: Array<Payout>;
  pgFeeAmount: number;
  /** 수취자 합 + PG 수수료 + 원천징수 = 확정 거래액 + 재발송비 + 소비자 배송비 + 반품 시 차감한 배송비 ± 운임 정산 */
  check: {
    total: number;
    inflowAmount: number;
    confirmedSalesAmount: number;
    withholdingAmount: number;
    balanced: boolean;
  };
}

export interface TaxDocument {
  documentId: number;
  type: TaxDocumentType;
  typeLabel: string;
  direction: string;
  counterpartyName: string;
  supplyAmount: number;
  vatAmount: number;
  totalAmount: number;
  status: TaxDocumentStatus;
  statusLabel: string;
  /** 앞 8 · 뒤 4 마스킹 */
  approvalNumber: string | null;
  issuedDate: string | null;
  dueDate: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectReason: string | null;
  rejectReasonLabel: string | null;
  fileName: string | null;
  /** 현금영수증을 브랜드가 확인했는지 자동으로 확인됐는지 — 확인 전이면 null */
  confirmedBy?: "BRAND" | "AUTO" | null;
  /** 현금영수증이 자동으로 확인되는 때 */
  autoConfirmAt?: string | null;
  /** 인플루언서 세금계산서의 공급자 등록번호 */
  supplierRegistrationNumber?: string | null;
  actions: {
    canVerify: boolean;
    canRegister: boolean;
    /** 현금영수증 요청 */
    canRequestReceipt: boolean;
  };
  /**
   * 공급받는자(M4) — 인플루언서 세금계산서 · 현금영수증은 공구 브랜드, 브랜드 세금계산서는 운영사
   * (서버 `company.*`), 원천징수영수증은 null이다.
   */
  recipient: TaxRecipient | null;
  /** 발행 방식(C10) — SYSTEM: 시스템 생성(원천징수영수증) · MANUAL: 사람이 발행하고 승인번호 · 파일 등록 */
  issueMethod?: "SYSTEM" | "MANUAL" | null;
  /**
   * 확인 처리자 이름(어-23) — 확인 전 · 시스템 처리면 null.
   * 현금영수증은 이름이 운영자가 아니다 — 브랜드가 확인하면 판매자 id를 이름으로 푼 값, 자동 확인이면 null이다.
   */
  verifiedByName?: string | null;
  /** 현금영수증 미제출(12.22 S-4) — 제출 기한(dueDate)이 지나도록 한 번도 올리지 않았다. statusLabel도 「미제출」 */
  submitOverdue: boolean;
  /** 현금영수증을 마지막으로 요청한 때 */
  receiptRequestedAt: string | null;
  /** 수정세금계산서의 근거가 된 환불 */
  creditBasis: {
    /** 처음 세금계산서 승인번호 — 발행에 필요해 가리지 않는다 */
    originalApprovalNumber: string | null;
    originalIssuedDate: string | null;
    clawbackNumber: string;
    refundedOn: string;
  } | null;
}

/** AdminSettlementTaxRecipient — 운영사 사업자 정보 · 빈 값은 null */
export interface TaxRecipient {
  name: string | null;
  representative: string | null;
  registrationNumber: string | null;
  address: string | null;
  /** 세금계산서 수신 이메일 — 미설정이면 null */
  taxEmail: string | null;
}

export interface FixedFee {
  contractId: number;
  amount: number | null;
  trigger: string | null;
  triggerLabel: string | null;
}

export interface SettlementItem {
  itemId: number;
  orderId: number;
  deliveryGroupId: number;
  orderNumber: string;
  subOrderNumber: string | null;
  consumerNameMasked: string;
  productName: string;
  optionName: string | null;
  quantity: number;
  returnedQuantity: number;
  settledQuantity: number;
  unitPrice: number;
  paidAmount: number;
  status: SettlementItemStatus;
  statusLabel: string;
  settledAmount: number;
  /** 퍼센트 값(10.0 = 10%) — %로 정한 계약만. 1개당 금액으로 정한 계약은 null */
  rewardRate: number | null;
  rewardAmount: number;
}

export interface SettlementItems {
  total: number;
  returnCount: number;
  /** 교환 재발송 건수 */
  exchangeCount: number;
  /** 최근 5건 — 주문번호 내림차순 */
  rows: Array<SettlementItem>;
  footer: {
    paidAmount: number;
    settledAmount: number;
    itemRewardTotal: number;
    /** 정산 리워드 — 합의로 바뀌었으면 항목 합과 다르다 */
    rewardAmount: number;
  };
}

export interface BlockReason {
  code: string;
  label: string;
}

export interface FailedPayout {
  payoutId: number;
  payee: SettlementPayee;
  payeeLabel: string;
  amount: number;
  failedAt: string;
  failCode: string | null;
  failReason: string | null;
  attempt: number;
  /** 재분배 상한 */
  retryLimit: number;
}

export interface SettlementRail {
  status: SettlementStatus;
  statusLabel: string;
  statusTone: SettlementTone;
  confirmedSalesAmount: number;
  brandPayoutAmount: number;
  creatorPayoutAmount: number;
  reviewDueAt: string;
  deadlineAt: string | null;
  confirmedAt: string | null;
  confirmReason: SettlementConfirmReason | null;
  confirmReasonLabel: string | null;
  payoutDueDate: string | null;
  /** 지급 예정일 근거 — 「자동 확정 10.06 + 3영업일 · 10.09 한글날 제외」 */
  payoutBasis: string | null;
  paidAt: string | null;
  /** 지급 보류 사유 — 확정 전 · 보류 없음이면 [] */
  blockReasons: Array<BlockReason>;
  /** PAYOUT_FAILED일 때 첫 실패 행 */
  failedPayout: FailedPayout | null;
  /** 계정 이용 정지로 지급이 보류된 수취자(C9 · 어-18) — 둘 다면 BRAND · 정지 보류가 없으면 null */
  suspensionPayee?: SettlementPayee | null;
  /** 그 정지의 사유 라벨 */
  suspensionReasonLabel?: string | null;
  /** 정지 처리자 이름 */
  suspendedByName?: string | null;
  /** 정지 시각(UTC) */
  suspendedAt?: string | null;
}

export interface SettlementActions {
  canRedistribute: boolean;
  canVerifyInvoice: boolean;
  canRegisterBrandInvoice: boolean;
  canDownloadStatement: boolean;
}

export interface SettlementHistory {
  eventType: SettlementEventType;
  label: string;
  actorType: SettlementActorType;
  actorLabel: string;
  detail: string | null;
  occurredAt: string;
}

/** AdminSettlementDetail */
export interface SettlementDetail {
  settlementId: number;
  settlementNumber: string;
  status: SettlementStatus;
  statusLabel: string;
  statusTone: SettlementTone;
  overview: SettlementOverview;
  stage: SettlementStage;
  breakdown: Breakdown;
  clawbacksApplied: Array<AppliedClawback>;
  adjustment: Adjustment | null;
  /** 확정 전(REVIEWING · ADJUSTING) null */
  payouts: Payouts | null;
  /** 계좌번호 보기 */
  unmask: {
    /** 이 운영자가 열 수 있는지 */
    allowed: boolean;
    unmasked: boolean;
    remainingSeconds: number | null;
  };
  taxDocuments: Array<TaxDocument>;
  fixedFee: FixedFee | null;
  items: SettlementItems;
  rail: SettlementRail;
  actions: SettlementActions;
  /** 최신순 */
  history: Array<SettlementHistory>;
}

// ── 처리할 일 ────────────────────────────────────────

export type SettlementTodoKind =
  | "PAYOUT_RESEND"
  /** 3번 모두 실패해 결제대행사에 직접 요청한다 */
  | "PAYOUT_MANUAL"
  | "CASH_RECEIPT_REQUEST"
  | "TAX_INVOICE_VERIFY"
  | "CLAWBACK_CLAIM"
  /** 청구하고 14일이 지나도 입금 완료가 아니다 */
  | "CLAWBACK_DEPOSIT"
  | "FEE_INVOICE_ISSUE"
  | "CREDIT_INVOICE_ISSUE";

/** AdminSettlementPayoutSide — 한쪽 몫. 이미 보냈으면 `paidAt` */
export interface PayoutSide {
  amount: number;
  status: PayoutStatus;
  /** 보낼 날 — 정해지지 않았으면 null */
  payDate: string | null;
  paidAt: string | null;
  /** 지급 보류 사유 코드 — 보류일 때만 */
  blockReason: string | null;
  blockReasonLabel: string | null;
}

/** AdminSettlementUpcomingItem — 양쪽 지급일이 다르면 두 묶음에 모두 나온다 */
export interface UpcomingItem {
  settlementId: number;
  settlementNumber: string;
  groupBuyTitle: string;
  brandName: string;
  showroomName: string;
  status: SettlementStatus;
  brand: PayoutSide;
  creator: PayoutSide;
  /** 정산 확인 마감 — 정산 확인 중만 */
  reviewDueAt: string | null;
  /** 합의 기한 — 조정 협의만 */
  agreementDueAt: string | null;
}

/** AdminSettlementUpcoming — 지급일이 빠른 순, 정해지지 않은 묶음이 맨 뒤 */
export interface SettlementUpcoming {
  settlementCount: number;
  groups: Array<{
    payDate: string | null;
    totalAmount: number;
    items: Array<UpcomingItem>;
  }>;
}

/** AdminSettlementPaidItem — 양쪽을 모두 지급한 정산 */
export interface PaidItem {
  settlementId: number;
  settlementNumber: string;
  groupBuyTitle: string;
  brandName: string;
  showroomName: string;
  /** 나중에 지급한 쪽의 시각 */
  paidAt: string;
  brandAmount: number;
  creatorAmount: number;
  withholdingAmount: number;
  pgFeeAmount: number;
  confirmedSalesAmount: number;
}

/** AdminSettlementTodo — 할 일마다 한 줄이라 같은 정산이 두 번 나올 수 있다 */
export interface SettlementTodo {
  kind: SettlementTodoKind;
  kindLabel: string;
  settlementId: number;
  settlementNumber: string;
  groupBuyTitle: string;
  brandName: string;
  showroomName: string;
  /** 수정세금계산서는 음수 */
  amount: number;
  dueAt: string | null;
  overdue: boolean;
  /** 지급 실패만 */
  payoutId: number | null;
  /** 서류 할 일만 */
  documentId: number | null;
  /** 반환 청구 · 입금 확인만 */
  clawbackNumber: string | null;
  lastMemo: RecordMemo | null;
}

// ── 액션(7-5 ~ 7-7) ──────────────────────────────────

/** AdminPayoutAccountSource — 운영자는 계좌를 입력하지 않고 출처만 고른다 */
export type PayoutAccountSource = "CURRENT_PROFILE" | "PREVIOUS";

export interface RedistributePayload {
  payoutId: number;
  accountSource: PayoutAccountSource;
}

/** CreatorPrivacyAccessReason */
export type AccountAccessReason =
  | "CS_RESPONSE"
  | "SETTLEMENT_WITHHOLDING_CHECK"
  | "CONTRACT_DISPUTE"
  | "INVESTIGATION_COOPERATION";

/** AdminTaxInvoiceVerifyResult(백엔드 12-20) — 반려 사유는 코드가 아니라 운영자가 쓴 문장이다 */
export type InvoiceVerifyResult = "APPROVE" | "REJECT";

export interface VerifyPayload {
  documentId: number;
  result: InvoiceVerifyResult;
  /** REJECT면 필수(1 ~ 500자) · 스튜디오에 그대로 보인다 */
  rejectReason?: string;
  /** 파일에서 읽은 승인번호(선택 · APPROVE일 때만 저장) — 00000000-00000000-00000000 */
  approvalNumber?: string;
}

export interface BrandInvoicePayload {
  documentId: number;
  file: File;
  /** 서버 형식 `00000000-00000000-00000000` */
  approvalNumber: string;
  /** YYYY-MM-DD */
  issuedDate: string;
}
