/*
  주문 조회(거래 관리 › 주문 조회 · 06a) 타입 — 백엔드 `AdminOrderDto`(api/admin/transaction/dto)와 1:1.
  열거값은 `domain/order/type/*` · `domain/payment/type/PaymentMethod`의 상수 이름을 그대로 옮겼다.
  LocalDateTime은 UTC 순간 ISO 문자열(`2026-10-03T10:12:00Z`)로 온다 — 영업일 기한도 KST로 계산해 UTC로 바꾼 값이다.
  화면 전용 타입(URL 조건 · 표시 배지)은 맨 아래에 따로 둔다.
*/

import type { RecordMemo } from "@/features/recordMemo/types";
import type { BaseParams } from "@/common/types/page";

// ── 열거값 ──────────────────────────────────────────────

/** `AdminOrderTab` */
export type AdminOrderTab = "ALL" | "DELIVERY_ISSUE" | "CANCEL";

/** `AdminOrderSort` */
export type AdminOrderSort =
  | "PAID_DESC"
  | "PAID_ASC"
  | "AMOUNT_DESC"
  | "ISSUE_OLDEST";

/** `FulfillmentStatus` — PENDING(결제 대기)은 목록에 오지 않는다 */
export type FulfillmentStatus =
  | "PENDING"
  | "NEW"
  | "PREPARING"
  | "SHIPPING"
  | "RETURNING"
  | "DELIVERED"
  | "CONFIRMED"
  | "CANCELLED";

/** `TrackingAlert` */
export type TrackingAlert = "PICKUP_UNCONFIRMED" | "STALLED";

/** `OrderBadgeTone` */
export type OrderBadgeTone =
  | "NEUTRAL"
  | "INFO"
  | "WARNING"
  | "SUCCESS"
  | "DANGER";

/** `PaymentMethod` */
export type PaymentMethod = "CARD" | "EASY_PAY";

/** `DeliveryCarrier` */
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

/** `RefundTaskSource` */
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
  /** 추적 정지 뒤 소비자가 환불을 고름(1021 기-15) */
  | "STALL_REFUND_CHOSEN";

/** `RefundTaskOrigin` */
export type RefundTaskOrigin = "PG_AUTO" | "OPERATOR";

/** `RefundTaskStatus` */
export type RefundTaskStatus =
  | "PENDING"
  | "EXECUTING"
  | "DONE"
  | "FAILED"
  | "VOID";

/** `OperatorRefundReason` — 06a는 RECALL · POST_CONFIRM_DEFECT · NOT_RECEIVED만 받는다(나머지 둘은 06b 전용) */
export type OperatorRefundReason =
  | "NOT_RECEIVED"
  | "DISPUTE_ACCEPTED"
  | "POST_CONFIRM_DEFECT"
  | "RECALL"
  | "INSPECTION_UNANSWERED";

/** `SellerCancelReason` */
export type SellerCancelReason =
  | "SOLD_OUT"
  | "DEFECT"
  | "UNDELIVERABLE_AREA"
  | "ETC";

/** `ClaimReason` — B6은 DAMAGED_OR_DEFECTIVE · WRONG_OR_LATE_DELIVERY만 받는다 */
export type ClaimReason =
  | "CHANGE_OF_MIND"
  | "ORDER_MISTAKE"
  | "SIZE_MISMATCH"
  | "DAMAGED_OR_DEFECTIVE"
  | "WRONG_OR_LATE_DELIVERY"
  | "OTHER";

/** `ClaimType` */
export type ClaimType = "RETURN" | "EXCHANGE";

/**
 * `ClaimChargeType` — 교환 선결제 · 반려 재발송비(둘 다 편도 재발송 배송비) · 교환 사유 번복
 * (재발송 배송비 + 착불 운임 · 1021 기-17)
 */
export type ClaimChargeType =
  | "EXCHANGE_RESHIP"
  | "REJECT_RESHIP"
  | "OVERTURN_RESHIP";

/** `ClaimChargeStatus` */
export type ClaimChargeStatus =
  | "PENDING"
  | "PAID"
  | "DEDUCTED"
  | "COVERED"
  | "VOID"
  | "REFUNDED"
  | "WAIVED";

/** `ClaimStatus` */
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

/** `ClaimResult` — 종결 결과 */
export type ClaimResult = "REFUNDED" | "EXCHANGED" | "REJECTED" | "CANCELLED";

/** `StallChoice` — 추적 정지 소비자 선택(1021 기-15) */
export type StallChoiceValue = "RESHIP" | "REFUND";

/** `OrderCancelType` — 취소 칸의 「취소 종류」 */
export type OrderCancelType = "CONSUMER" | "REQUEST_APPROVED" | "SELLER_DIRECT";

// ── 목록 ────────────────────────────────────────────────

/** `GET /v1/admin/orders` 쿼리 — 빈 값은 보내지 않는다 */
export interface AdminOrderListQuery extends BaseParams {
  tab?: AdminOrderTab;
  status?: FulfillmentStatus;
  marketId?: number;
  groupBuyId?: number;
  creatorId?: number;
  /** 소비자 상세에서 넘어온 진입(56 C1) — 그 소비자의 주문만 */
  userId?: number;
  paymentMethod?: PaymentMethod;
  trackingAlert?: TrackingAlert;
  /** 한 칸 검색 — 있으면 나머지 조건과 기간을 모두 무시한다 */
  q?: string;
  sort?: AdminOrderSort;
  /** 결제일 시작(포함) — yyyy-MM-dd */
  from?: string;
  /** 결제일 끝(포함) — yyyy-MM-dd */
  to?: string;
  /** 검토 중 취소 요청이 있는 하위주문만(56 C1) — 요약은 무시한다 */
  cancelRequested?: boolean;
  /** 발송 기한이 지났는데 아직 보내지 않은 하위주문만 — 요약은 무시한다 */
  shipOverdue?: boolean;
  cancelType?: OrderCancelType;
}

/** `GET /v1/admin/orders/summary` 쿼리 — 탭 · 상태 · 이상 유형 · 정렬은 받지 않는다 */
export type AdminOrderSummaryQuery = Omit<
  AdminOrderListQuery,
  | "tab"
  | "status"
  | "trackingAlert"
  | "sort"
  | "page"
  | "size"
  | "cancelRequested"
  | "shipOverdue"
  | "cancelType"
>;

/** `AdminOrderTodo` — 대신 처리할 수 있게 된 일 한 줄 */
export interface OrderTodo {
  /** 발송 기한 지남 · 취소 요청 미응답 · 환불 기한 지남 */
  kind: "SHIP_OVERDUE" | "CANCEL_REQUEST_OVERDUE" | "STALL_CHOICE_OVERDUE";
  kindLabel: string;
  orderId: number;
  orderNumber: string;
  deliveryGroupId: number;
  subOrderNumber: string;
  paidAt: string;
  recipientName: string;
  marketId: number;
  brandName: string;
  groupBuyId: number | null;
  groupBuyTitle: string | null;
  itemSummary: string;
  /** 상품 합계 + 배송비 */
  amount: number;
  dueAt: string;
  overdueBusinessDays: number;
  cancelRequestId: number | null;
  shipmentId: number | null;
  stallChoiceLabel: string | null;
  lastMemo: RecordMemo | null;
}

/** `GET /v1/admin/orders/todo` 쿼리 */
export interface OrderTodoQuery {
  marketId?: number;
  groupBuyId?: number;
  creatorId?: number;
}

/** `AdminGroupBuyShippingProgress` — 공구별 발송 현황 한 줄 */
export interface GroupBuyShipping {
  groupBuyId: number;
  groupBuyTitle: string;
  brandName: string;
  /** 남은 하위주문 가운데 가장 이른 기한 */
  shipDueAt: string;
  shippedCount: number;
  remainingCount: number;
}

/** `AdminOrderClaimSummary` — 하위주문의 반품 · 교환 요약(가장 최근 신청 1건 + 건수) */
export interface AdminOrderClaimSummary {
  claimId: number;
  claimNumber: string;
  type: ClaimType;
  status: ClaimStatus;
  /** 종결 전이면 null */
  result: ClaimResult | null;
  /** 「반품완료」 · 「교환완료」 · 「환불완료」 · 「반품 반려」 · 「반품 진행중」 … */
  label: string;
  /** 신청 시각(이벤트) */
  requestedAt: string;
  /** 접수된 반품 · 교환 건수 — 2 이상이면 「외 N건」 */
  count: number;
}

/** `AdminOrderStallChoice` — 추적 정지 · 소비자 선택(1021 기-15) */
export interface AdminOrderStallChoice {
  /** WAITING · OPEN · CHOSEN */
  state: "WAITING" | "OPEN" | "CHOSEN";
  /** 선택 개방 시각 = 추적 정지 판정 + N일(이벤트 시각 · UTC) */
  opensAt: string | null;
  /** 선택 개방까지 N일 — 개방 전(WAITING)이면 서버가 늘 채운다 */
  daysUntilOpen: number | null;
  daysStalled: number | null;
  choice: StallChoiceValue | null;
  /** 「재발송」 · 「환불」 */
  choiceLabel: string | null;
  /** 이벤트 시각 · UTC */
  chosenAt: string | null;
}

/** `AdminOrderGroupSummary` */
export interface AdminOrderGroupSummary {
  deliveryGroupId: number;
  subOrderNumber: string;
  brandName: string;
  status: FulfillmentStatus;
  statusLabel: string;
  statusTone: OrderBadgeTone;
  trackingAlert: TrackingAlert | null;
  trackingAlertLabel: string | null;
  /** 발송 기한 — 공구 진행 중이면 null */
  shipDueAt: string | null;
  shipOverdue: boolean;
  cancelRequested: boolean;
  /** 행 확장 항목 요약 — 「데일리 선크림 외 1종」(1종이면 옵션까지) */
  itemSummary: string;
  /** 항목 수량 합 */
  itemQuantity: number;
  /** 상품 합계 + 배송비 — 한 주문의 합이 `totalAmount` */
  amount: number;
  carrier: DeliveryCarrier | null;
  carrierLabel: string | null;
  trackingNumber: string | null;
  /** 공구명(계약 제목) — 공구 밖 하위주문이면 null */
  groupBuyTitle: string | null;
  /** 배송 이상 기준 시각 — 송장 등록 · 마지막 추적 · 반송 감지. 이상이 없으면 null */
  issueSince: string | null;
  /** 배송 이상 경과 문구 — 「등록 후 26시간」 · 「8일 무갱신」 · 「감지 09.12」 */
  issueElapsedLabel: string | null;
  /** 반품 · 교환 요약 — 없으면 null */
  claim: AdminOrderClaimSummary | null;
  /**
   * 추적 정지 · 소비자 선택 — 하위주문 상세 `stallChoice`와 같은 값. 없으면 null
   */
  stallChoice: AdminOrderStallChoice | null;
  /** 송장이 여러 장이면 `shipments`를 본다 */
  lastTrackingAt: string | null;
  lastTrackingLabel: string | null;
  deliveredAt: string | null;
  purchaseConfirm: AdminOrderPurchaseConfirm | null;
  cancel: AdminOrderCancel | null;
  /** 가장 최근 환불(거절된 것 제외) */
  refund: AdminOrderRefundResult | null;
  /** 취소를 뺀 상품 수 */
  itemCount: number;
  shippedItemCount: number;
  /** 송장이 2장 이상일 때만 */
  shipments: Array<AdminOrderShipmentRow>;
}

/** `AdminOrderShipmentRow` */
export interface AdminOrderShipmentRow {
  shipmentId: number;
  carrierLabel: string;
  trackingNumber: string;
  statusLabel: string;
  itemNames: Array<string>;
  lastTrackingAt: string | null;
  lastTrackingLabel: string | null;
}

/** `AdminOrderRefundResult` */
export interface AdminOrderRefundResult {
  refundNo: string;
  status: RefundTaskStatus;
  /** 환불 대기 · 환불 처리 중 · 환불 완료 · 환불 실패 */
  statusLabel: string;
  amount: number;
  executedAt: string | null;
}

/** `AdminOrderListItem` */
export interface AdminOrderListItem {
  orderId: number;
  orderNumber: string;
  paidAt: string;
  recipientName: string;
  totalAmount: number;
  groups: Array<AdminOrderGroupSummary>;
  /** 운영자가 볼 것이 있는 하위주문 수 */
  attentionCount: number;
}

/** `AdminOrderSummaryResponse` */
export interface AdminOrderSummary {
  /** ALL · DELIVERY_ISSUE · CANCEL 세 키가 항상 있다 */
  tabCounts: Record<AdminOrderTab, number>;
  /**
   * 상태 셀렉트 건수(전체 탭 기준) — PENDING을 뺀 키가 항상 있다. 상태가 갈린 주문은 상태마다
   * 세므로 합이 전체보다 클 수 있다
   */
  statusCounts: Record<Exclude<FulfillmentStatus, "PENDING">, number>;
  /** 이상 유형 셀렉트 건수(배송 이상 탭 기준) — 반송 중은 `status=RETURNING`과 같은 수 */
  deliveryIssueCounts: Record<TrackingAlert | "RETURNING", number>;
}

/** `AdminGroupBuyCreatorOption` — 인플루언서 셀렉트 한 줄 */
export interface AdminOrderCreatorOption {
  creatorId: number;
  /** 쇼룸명 — 공구 목록 `creatorName`과 같은 값 */
  showroomName: string | null;
}

// ── 상세 ────────────────────────────────────────────────

/** `AdminOrderConsumer` */
export interface AdminOrderConsumer {
  userId: number;
  name: string | null;
}

/** `AdminOrderPrivacy` — 이 운영자가 이 주문만 10분 동안 연다 */
export interface AdminOrderPrivacy {
  /** 최고관리자만 */
  unmaskAllowed: boolean;
  unmasked: boolean;
  operatorName: string | null;
  unmaskedAt: string | null;
  expiresAt: string | null;
  remainingSeconds: number | null;
}

/** `AdminOrderRecipient` — 열기 전에는 연락처를 가리고 주소는 시 · 군 · 구까지만 온다 */
export interface AdminOrderRecipient {
  name: string;
  phone: string;
  /** 열기 전에는 null */
  zipCode: string | null;
  address: string;
  /** 열기 전에는 null */
  detailAddress: string | null;
  /** 열기 전에는 null — 있는지는 `hasMemo` */
  memo: string | null;
  hasMemo: boolean;
  privacy: AdminOrderPrivacy;
}

/** `AdminOrderPayment` */
export interface AdminOrderPayment {
  paymentId: string;
  /** `PaymentStatus` 이름 — PAID · CANCELLED … */
  status: string;
  methodLabel: string;
  amount: number;
  /** 부분 취소 누적액 */
  cancelledAmount: number;
  paidAt: string;
  /**
   * 운영자 사유 환불 상한 = 취소 가능 잔액 − 아직 나가지 않은 환불(대기 · 집행 중 · 실패).
   * 넘기면 409 `REFUND_AMOUNT_EXCEEDED`
   */
  operatorRefundableAmount: number;
}

/** `AdminOrderInquiry` — 이 주문을 가리키는 1:1 문의 */
export interface AdminOrderInquiry {
  inquiryId: number;
  inquiryNumber?: string;
  typeLabel: string;
  createdAt: string;
  answered: boolean;
  /** 답변을 기다리는 문의의 글 — 답변했으면 null */
  waitingContent: string | null;
}

/** `AdminOrderAdditionalPayment` — 클레임 재발송비 결제(성립한 것만) */
export interface AdminOrderAdditionalPayment {
  deliveryGroupId: number;
  collectionId: number;
  /** 그 요청의 첫 클레임 — 06b 상세 링크 */
  claimId: number;
  claimNumber: string;
  chargeId: number;
  chargeType: ClaimChargeType;
  /** 「교환 재발송비」 · 「반려 재발송비」 */
  typeLabel: string;
  amount: number;
  status: ClaimChargeStatus;
  statusLabel: string;
  paymentId: string;
  /** PG 거래번호 */
  pgTxId: string | null;
  methodLabel: string;
  paidAt: string | null;
  /** 결제됐고 취소 전이면 결제액, 아니면 0(전액 취소만 한다) */
  cancellableAmount: number;
}

/** `AdminOrderShipping` */
export interface AdminOrderShipping {
  shipDueAt: string | null;
  shipDueBusinessDays: number;
  /** 발송 기한 멈춤 — 취소 요청 검토 중(12-20 L-1). 그동안 `shipDueAt`은 멈추기 전 값이고 기한 경과로 세지 않는다 */
  shipDuePaused: boolean;
  shipOverdue: boolean;
  overdueNoticeCount: number;
  /** 마지막 자동 알림 시각 — 알림 전이면 null */
  lastOverdueNoticeAt: string | null;
  prepareStartedAt: string | null;
  shippedAt: string | null;
  carrier: DeliveryCarrier | null;
  carrierLabel: string | null;
  trackingNumber: string | null;
  /** 송장 출처 — SELLER(브랜드 등록) · ADMIN(운영자 대행). 송장이 없으면 null */
  invoiceSource: "SELLER" | "ADMIN" | null;
  invoiceSourceLabel: string | null;
  trackingAlert: TrackingAlert | null;
  trackingAlertLabel: string | null;
  lastTrackingAt: string | null;
  /** 마지막 스캔 문구(「간선 상차」) — 연동 업체 원문 · 스캔 전이면 null */
  lastTrackingLabel: string | null;
  returnDetectedAt: string | null;
  returnCompletedAt: string | null;
  deliveredAt: string | null;
  /** 「자동 확인」 · 「운영자 정정」 · 「운영자 처리 · 추적 정지」 */
  deliveredSourceLabel: string | null;
  /**
   * 공구 마감 시각(어-12 · 5d6789ec) — 실제 종결 시각(기간 종료 · 조기 마감 · 중단). 발송 기한의 기산점.
   * 공구 진행 중 · 공구 주문이 아니면 null
   */
  groupBuyClosedAt?: string | null;
  /**
   * 배송완료일 이의 처리 건수(어-13) — 소비자 수령일 이의로 운영자가 배송완료일을 정정한 횟수.
   * 반려 이의(disputeCount)와 별개 · 정정하지 않은 이의는 세지 않는다
   */
  deliveredAtDisputeCount?: number;
}

/** `AdminOrderPurchaseConfirm` */
export interface AdminOrderPurchaseConfirm {
  paused: boolean;
  remainingDays: number | null;
  /** 확정 예정 — 정지 중이면 null */
  dueAt: string | null;
  confirmedAt: string | null;
  /** DELIVERED(배송완료 + 7일) · SHIPPED(송장 등록 + 28일) */
  basis: "DELIVERED" | "SHIPPED";
}

/** `AdminOrderCancel` */
export interface AdminOrderCancel {
  cancelledAt: string;
  cancelTypeLabel: string;
  reasonLabel: string | null;
  reasonDetail: string | null;
}

/** `AdminOrderCancelRequest` */
export interface AdminOrderCancelRequest {
  cancelRequestId: number;
  reasonLabel: string;
  reasonDetail: string | null;
  requestedAt: string;
  respondDueAt: string;
  respondOverdue: boolean;
  orderProductIds: Array<number>;
}

/** `AdminOrderItem` */
export interface AdminOrderItem {
  orderProductId: number;
  productName: string;
  optionName: string | null;
  quantity: number;
  returnedQuantity: number;
  /** 주문 단가 */
  price: number;
  /** `OrderProductStatus` 이름 — PENDING · PAID · PURCHASE_CONFIRMED · CANCELLED · RETURNED */
  status: string;
  cancelTypeLabel: string | null;
}

/** `AdminOrderRefund` */
export interface AdminOrderRefund {
  refundTaskId: number;
  refundNo: string;
  source: RefundTaskSource;
  origin: RefundTaskOrigin;
  originLabel: string;
  amount: number;
  status: RefundTaskStatus;
  lastError: string | null;
  executedAt: string | null;
  createdAt: string;
}

/** `AdminOrderActiveClaim` */
export interface AdminOrderActiveClaim {
  claimId: number;
  claimNumber: string;
  type: ClaimType;
  status: ClaimStatus;
  statusLabel: string;
  /**
   * 클레임 대상 주문 항목 — `items[].orderProductId`와 같은 값. 항목을 모르면 null
   */
  orderProductId: number | null;
}

/** `AdminOrderHistory` */
export interface AdminOrderHistory {
  eventType: string;
  label: string;
  /** `FulfillmentActorType` 이름 — SYSTEM · SELLER · ADMIN · CONSUMER · TRACKER */
  actorType: string;
  /** 운영자가 한 일만 */
  actorName: string | null;
  detail: string | null;
  occurredAt: string;
}

/** `AdminOrderSettlementClawback` */
export interface AdminOrderSettlementClawback {
  clawbackNumber: string;
  /** BRAND · CREATOR */
  side: string;
  /** PENDING · APPLIED · UNRECOVERABLE */
  status: string;
  statusLabel: string;
  amount: number;
}

/** `AdminOrderSettlement` */
export interface AdminOrderSettlement {
  settlementId: number;
  settlementNumber: string;
  status: string;
  statusLabel: string;
  confirmedAt: string | null;
  settledAmount: number;
  rewardAmount: number;
  clawbacks: Array<AdminOrderSettlementClawback>;
}

/** `AdminOrderActions` — 버튼 노출의 정본. 거짓이면 그리지 않는다 */
export interface AdminOrderActions {
  canCorrectDeliveredAt: boolean;
  canRegisterShipment: boolean;
  canCancel: boolean;
  canEnqueueRefund: boolean;
  canOpenDefectClaim: boolean;
  canApproveCancelRequest: boolean;
}

/** `AdminOrderGroupDetail` */
export interface AdminOrderGroupDetail {
  deliveryGroupId: number;
  subOrderNumber: string;
  marketId: number;
  brandName: string;
  groupBuyNumber: string | null;
  /** 공구 · 인플루언서 — 공구 밖 하위주문이면 넷 다 null */
  groupBuyId: number | null;
  groupBuyTitle: string | null;
  creatorId: number | null;
  /** 인플루언서 쇼룸명 */
  creatorName: string | null;
  status: FulfillmentStatus;
  statusLabel: string;
  statusTone: OrderBadgeTone;
  shipping: AdminOrderShipping;
  purchaseConfirm: AdminOrderPurchaseConfirm | null;
  cancel: AdminOrderCancel | null;
  cancelRequest: AdminOrderCancelRequest | null;
  items: Array<AdminOrderItem>;
  refunds: Array<AdminOrderRefund>;
  activeClaims: Array<AdminOrderActiveClaim>;
  /** 오래된순 */
  history: Array<AdminOrderHistory>;
  settlement: AdminOrderSettlement | null;
  actions: AdminOrderActions;
  /** 추적 정지 · 소비자 선택 — 「선택 개방까지 N일」 · 소비자 선택. 없으면 null */
  stallChoice: AdminOrderStallChoice | null;
  /** 취소를 뺀 상품 수 */
  itemCount: number;
  shippedItemCount: number;
  /** 등록 순 */
  shipments: Array<AdminOrderShipment>;
  deliveryFee: number;
}

/** `ShipmentLine` — 상세의 송장 한 장 */
export interface AdminOrderShipment {
  shipmentId: number;
  carrier: DeliveryCarrier;
  carrierLabel: string;
  trackingNumber: string;
  status: string;
  statusLabel: string;
  lastLocation: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  /** 이 송장으로 보낸 상품 — 보낸 뒤 취소된 상품도 들어 있다 */
  items: Array<AdminOrderShipmentItem>;
  /** 이 송장의 배송 멈춤과 소비자 선택. 없으면 null */
  stall: AdminOrderStallChoice | null;
}

/** `ShipmentItem` */
export interface AdminOrderShipmentItem {
  /** 하위주문 안의 순번(1부터) — 송장 등록의 `itemNos`와 같은 번호 */
  itemNo: number;
  orderProductId: number;
  productOrderNumber: string | null;
  productName: string;
  optionName: string | null;
  quantity: number;
}

/** `AdminOrderDetailResponse` */
export interface AdminOrderDetail {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  paidAt: string;
  consumer: AdminOrderConsumer;
  recipient: AdminOrderRecipient;
  payment: AdminOrderPayment | null;
  inquiryCount: number;
  /** 이 주문을 가리키는 1:1 문의 — 최신순 · `inquiryCount`와 같은 집합 */
  inquiries: Array<AdminOrderInquiry>;
  /** ① 추가 결제 — 클레임 재발송비 중 PG 결제가 붙은 것(원래 결제와 거래가 따로) */
  additionalPayments: Array<AdminOrderAdditionalPayment>;
  groups: Array<AdminOrderGroupDetail>;
}

// ── 조치 요청 ───────────────────────────────────────────

/** `AdminCorrectDeliveredAtRequest` */
export interface CorrectDeliveredAtRequest {
  /** yyyy-MM-ddTHH:mm:ss */
  deliveredAt: string;
  reason: string;
  /** 송장이 여러 장이면 필수 */
  shipmentId?: number;
}

/** `AdminShipmentRequest` */
export interface ShipmentRequest {
  carrier: DeliveryCarrier;
  trackingNumber: string;
  note: string;
  /** 보낼 상품의 순번(1부터) — 비우면 보내지 않은 상품 전부 */
  itemNos?: Array<number>;
}

/** `AdminCancelRequest` */
export interface CancelCommand {
  reasonCode: SellerCancelReason;
  consumerMessage: string;
}

/** `AdminOperatorRefundRequest` */
export interface OperatorRefundRequest {
  reason: OperatorRefundReason;
  amount: number;
  detail: string;
  /** 상품 미수령이면 필수 */
  carrierCheckResult?: string;
}

/** `AdminDefectClaimItem` */
export interface DefectItem {
  orderProductId: number;
  quantity: number;
}

/** `AdminDefectClaimRequest` */
export interface DefectClaimRequest {
  items: Array<DefectItem>;
  reasonCode: ClaimReason;
  detail: string;
  evidenceImageUrls: Array<string>;
  /** 하자 인지일(yyyy-MM-dd · 필수 — 58 계획 5-11) — 배송완료일 이후 · 오늘 이전. 「인지 + 30일」 기산점 */
  defectNoticedOn: string;
}

/** `AdminDefectClaimResponse` */
export interface DefectClaimResponse {
  requestId: number;
  claimIds: Array<number>;
}

/** `AdminCancelRequestApproveCommand` */
export interface CancelRequestApproveCommand {
  /** 브랜드에 확인한 내용(500자) — 이력에만 남고 브랜드 알림에는 들어가지 않는다 */
  brandConfirmNote: string;
}

// ── 화면 전용 ───────────────────────────────────────────

/** 맨 위 글자 줄 */
export type OrderListTab =
  | "TASK"
  | "ISSUE"
  | "NEW"
  | "PREPARING"
  | "SHIPPING"
  | "DELIVERED"
  | "CONFIRMED"
  | "CANCEL"
  | "ALL";

export type OrderPeriod =
  | "TODAY"
  | "WEEK"
  | "MONTH"
  | "QUARTER"
  | "CUSTOM"
  | "ALL";

/** 그 칸에만 있는 상세 조건 */
export type OrderOnly =
  | ""
  | "SHIP_OVERDUE"
  | "CANCEL_REQUESTED"
  | "RETURNING"
  | "PICKUP_UNCONFIRMED"
  | "STALLED"
  | OrderCancelType;

/** 주소창 조건 — 비어 있으면 `resolveOrderParams`가 채운다 */
export interface OrderListParams extends BaseParams {
  tab: string;
  keyword: string;
  period: string;
  /** period=CUSTOM일 때만 쓴다 — yyyy-MM-dd */
  from: string;
  to: string;
  marketId: string;
  groupBuyId: string;
  creatorId: string;
  paymentMethod: string;
  only: string;
  sort: string;
  /** 소비자 상세에서 넘어온 진입 — 그 소비자의 주문만 */
  userId: string;
  /** 소비자 상세의 「취소 요청」 진입 — "true" */
  cancelRequested: string;
  /** 옛 주소 — 있으면 상세로 보낸다 */
  orderId: string;
}

export interface OrderListState {
  tab: OrderListTab;
  keyword: string;
  period: OrderPeriod;
  from: string;
  to: string;
  marketId: string;
  groupBuyId: string;
  creatorId: string;
  paymentMethod: "" | PaymentMethod;
  only: OrderOnly;
  sort: AdminOrderSort;
  userId: string;
  page: number;
  size: number;
}
