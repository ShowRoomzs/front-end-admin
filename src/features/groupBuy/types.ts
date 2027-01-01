/*
  공구 관리(어드민) — 서버 `/v1/admin/group-buys` 응답을 그대로 옮긴 타입.
  근거: back-end `api/admin/groupbuy/dto/*` · `domain/groupbuy/type/*`.

  판정 버튼(승인·반려·노출 중지·통지·집행·철회·긴급)은 서버 permissions로만 노출한다 —
  실행 API가 같은 판정으로 409를 내므로 FE가 조건을 복제하지 않는다.
*/

export type GroupBuyTone =
  | "NEUTRAL"
  | "INFO"
  | "WARNING"
  | "SUCCESS"
  | "DANGER";

/** GroupBuyStatus — 서버 상태 8종(TERMINATED 해지 포함 · 58 계획 6-5) */
export type GroupBuyStatus =
  | "PREPARING"
  | "READY"
  | "IN_PROGRESS"
  | "SUSPENSION_SCHEDULED"
  | "ENDED"
  | "SETTLED"
  | "SUSPENDED"
  /** 계약 해지로 오픈 전 종결(1021 기-05) — 서버 main에 새로 생겼다. 탭은 「중단」에 묶인다 */
  | "TERMINATED";

export type GroupBuyPostStatus =
  | "NOT_WRITTEN"
  | "WRITING"
  | "PENDING_APPROVAL"
  | "REJECTED"
  | "SCHEDULED"
  | "EXPOSED"
  | "EXPOSURE_SUSPENDED"
  | "CLOSED";

export type AdminGroupBuyTab =
  | "ALL"
  | "ACTION_REQUIRED"
  | "PREPARING"
  | "READY"
  | "IN_PROGRESS"
  | "ENDED"
  | "SETTLED"
  | "SUSPENDED";

export type AdminGroupBuySort =
  | "ACTION_REQUIRED_FIRST"
  | "CREATED_DESC"
  | "START_AT_ASC"
  | "END_AT_ASC"
  | "END_AT_DESC"
  | "SALES_DESC";

export type AdminGroupBuyQueue =
  | "OPEN_REVIEW"
  | "SUSPEND_REQUEST"
  | "EARLY_CLOSE_REQUEST"
  | "POST_FIX_REVIEW"
  | "APPEAL_REVIEW";

export type GroupBuyActorType = "SELLER" | "CREATOR" | "ADMIN" | "SYSTEM";

export type GroupBuyCloseType =
  | "COMPLETED"
  | "EARLY_CLOSED"
  | "SUSPENDED"
  /** 계약 해지로 오픈 전 종결(1021 기-05) */
  | "CONTRACT_TERMINATED";

export type PostRejectReason =
  | "AD_EFFECT_ASSERTION"
  | "AD_MEDICAL_CLAIM"
  | "AD_SUPERLATIVE"
  | "CONTRACT_PRODUCT_MISMATCH"
  | "CONTRACT_PRICE_MISMATCH"
  | "DISCLOSURE_DAMAGED"
  | "ETC";

export type PostHideReason =
  | "AD_EFFECT_ASSERTION"
  | "AD_MEDICAL_CLAIM"
  | "AD_SUPERLATIVE"
  | "DISCLOSURE_DAMAGED"
  | "CONTRACT_MISMATCH"
  | "FALSE_INFORMATION"
  | "ETC";

export type SuspensionReasonClause =
  | "ART17_1_LAW"
  | "ART17_2_IP_DEFECT"
  | "ART17_3_BREACH"
  | "ART17_4_DISPUTE";

export type EmergencySuspensionReason =
  | "CONSUMER_HARM"
  | "AUTHORITY_ORDER"
  | "DAMAGE_SURGE";

export type SuspensionWithdrawReason =
  | "RECTIFIED"
  | "NOT_A_VIOLATION"
  | "NOT_BRAND_FAULT"
  | "ETC";

export type GroupBuyIssueType =
  | "CONTENT_FULFILLMENT"
  | "TERMS_INTERPRETATION"
  | "SETTLEMENT_AMOUNT"
  | "ETC";

export type FulfillmentResult = "FULFILLED" | "UNFULFILLED";

export type FulfillmentDuty =
  | "SHOWROOM_POST"
  | "FEED"
  | "REELS"
  | "STORY"
  | "ORDER_DELIVERY";

export type SettlementBlocker =
  | "UNCLOSED_ORDERS"
  | "FULFILLMENT_PENDING"
  | "FULFILLMENT_DISPUTE"
  | "CLOSURE_UNKNOWN";

// ── 목록 ──────────────────────────────────────────────

export interface AdminGroupBuyListParams {
  tab: AdminGroupBuyTab;
  keyword: string;
  sort: AdminGroupBuySort;
  page: number;
  size: number;
}

export interface AdminGroupBuyListItem {
  groupBuyId: number;
  groupBuyNumber: string;
  title: string;
  creatorName: string;
  brandName: string;
  itemCount: number;
  startAt: string;
  endAt: string;
  postStatus: GroupBuyPostStatus;
  postStatusLabel: string;
  postStatusTone: GroupBuyTone;
  status: GroupBuyStatus;
  statusLabel: string;
  statusTone: GroupBuyTone;
  actionRequired: boolean;
  /** 취소 · 반품을 뺀 판매 수량 · 금액 */
  soldQuantity: number;
  salesAmount: number;
  /** 계약에 적은 최소 준비 물량의 합 */
  minQuantity: number;
  /** 구매 확정 · 환불로 끝나지 않은 주문 수 */
  remainingOrders: number;
  /** 시작 전에 남은 일 — 준비 중 · 준비 완료만 */
  beforeOpenStepLabel: string | null;
  /** 실제로 끝난 시각. 끝나지 않았으면 null */
  endedAt: string | null;
}

/** 처리할 일 한 줄 — 기한이 이른 순. 한 공구에 일이 둘이면 두 줄이다 */
export interface AdminGroupBuyTodoItem {
  groupBuyId: number;
  groupBuyNumber: string;
  title: string;
  brandName: string;
  creatorName: string;
  kind: AdminGroupBuyQueue;
  kindLabel: string;
  dueAt: string | null;
  overdue: boolean;
  status: GroupBuyStatus;
  startAt: string;
  soldQuantity: number;
  minQuantity: number;
}

export interface AdminGroupBuySummary {
  queues: Partial<Record<AdminGroupBuyQueue, number>>;
  actionRequiredCount: number;
  tabCounts: Partial<Record<AdminGroupBuyTab, number>>;
  nearestDeadlines: Array<{
    queue: AdminGroupBuyQueue;
    groupBuyId: number;
    title: string;
    dueAt: string;
    daysLeft: number;
  }>;
  settlementWatch: {
    watchingCount: number;
    overdueCount: number;
    nearest: {
      groupBuyId: number;
      title: string;
      dueAt: string;
      reached: boolean;
    } | null;
  } | null;
}

// ── 상세 ──────────────────────────────────────────────

export interface FulfillmentCheck {
  result: FulfillmentResult;
  reason: string | null;
  checkedAt: string;
  checkedByName: string | null;
  auto: boolean;
}

export interface FulfillmentTarget {
  duties: Array<FulfillmentDuty>;
  counts: {
    feed: number | null;
    reels: number | null;
    story: number | null;
  } | null;
}

export interface AdminGroupBuyDetail {
  groupBuy: {
    groupBuyId: number;
    groupBuyNumber: string;
    title: string;
    status: GroupBuyStatus;
    statusLabel: string;
    statusTone: GroupBuyTone;
    createdAt: string;
    readyAt: string | null;
    openedAt: string | null;
    endedAt: string | null;
    closeType: GroupBuyCloseType | null;
    closeTypeLabel: string | null;
    settledAt: string | null;
  };
  timeline: {
    startAt: string;
    endAt: string;
    originalEndAt: string;
    totalDays: number;
    elapsedDays: number;
    daysUntilStart: number | null;
    daysUntilEnd: number | null;
    startOverdue: boolean;
  };
  brand: { marketId: number; name: string; pairThreadId: number | null };
  creator: { creatorId: number; name: string; accountId: string | null };
  contract: {
    contractId: number;
    contractNumber: string;
    concludedAt: string | null;
  };
  items: Array<{
    productId: number | null;
    productName: string;
    regularPrice: number | null;
    groupBuyPrice: number | null;
    /** %로 정한 계약만. 1개당 금액으로 정한 계약은 null */
    rewardRate: number | null;
    /**
     * 상품 개당 리워드 — 기본 옵션 1개 기준이다. 옵션가가 있으면
     * 옵션마다 다르니 `options[].unitReward`를 본다
     */
    expectedUnitReward: number | null;
    /** 옵션별 최소 물량의 합계 */
    minQuantity: number | null;
    /** 옵션별 판매가(공구가 + 옵션가) · 최소 물량 — 옵션 없는 상품은 이름 없는 1행 */
    options: Array<{
      variantId: number | null;
      variantName: string | null;
      salePrice: number | null;
      minQuantity: number | null;
      /**
       * 옵션 개당 리워드. %로 정한 계약은 ⌊옵션 판매가 × 리워드율 ÷ 100⌋ — 정산 · 계약서 PDF와 같은 계산(2026-11-15 백엔드 반영).
       * 옛 배포 서버는 내리지 않는다(undefined) · null이면 상품 `expectedUnitReward`로 대신 적는다
       */
      unitReward?: number | null;
    }>;
  }>;
  fixedFee: {
    amount: number | null;
    trigger: string | null;
    triggerLabel: string | null;
    displayText: string | null;
  };
  readiness: {
    gates: Array<{
      key: "STOCK_CONFIRMED" | "POST_SUBMITTED" | "OPEN_APPROVED";
      actorType: GroupBuyActorType;
      done: boolean;
      doneAt: string | null;
      doneByName: string | null;
      state: "DONE" | "WAITING" | "REJECTED" | "MY_TURN";
      tone: GroupBuyTone;
    }>;
  } | null;
  openReview: {
    submittedAt: string;
    slaBusinessDays: number;
    dueAt: string;
    daysLeft: number;
    startAt: string;
    overdue: boolean;
  } | null;
  post: {
    status: GroupBuyPostStatus;
    statusLabel: string;
    statusTone: GroupBuyTone;
    postNumber: string | null;
    title: string | null;
    content: string | null;
    disclosureText: string | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    reviewedByName: string | null;
    lastEditedAt: string | null;
    editCount: number;
    latestRevisionNo: number | null;
    rejection: {
      code: string;
      label: string | null;
      axis: string;
      axisLabel: string | null;
      detail: string;
      rejectedAt: string;
      rejectedByName: string | null;
    } | null;
    hidden: {
      code: string;
      label: string | null;
      detail: string;
      hiddenAt: string;
      hiddenByName: string | null;
      hiddenDays: number;
      revisionNo: number | null;
      ordersSinceHidden: number | null;
      /** 노출 중지 뒤 고친 시각 — 고치지 않았거나 유지로 끝났으면 null */
      fixedAt: string | null;
      /** 고친 글을 확인할 기한 */
      dueAt: string | null;
      overdue: boolean;
    } | null;
    closedBy: GroupBuyCloseType | null;
  };
  sales: {
    basis: "LIVE" | "ENDED" | "SUSPENDED" | "SETTLED";
    orderCount: number;
    amount: number;
    rewardAmount: number;
    /** 취소 · 반품을 뺀 판매 수량 */
    quantity: number;
    /** 판매 중일 때만 */
    todayOrderCount: number | null;
    /** 판매 시작일부터 오늘 또는 끝난 날까지 — 주문이 없는 날은 0 */
    dailyOrders: Array<{ date: string; orderCount: number }>;
    products: Array<{
      productId: number;
      productName: string;
      groupBuyPrice: number | null;
      quantity: number;
      minQuantity: number | null;
      amount: number;
      remainingStock: number;
      soldOut: boolean;
    }>;
  } | null;
  activeRequest: {
    requestId: number;
    type: "SUSPEND" | "EARLY_CLOSE";
    typeLabel: string;
    requesterType: GroupBuyActorType;
    requesterName: string;
    reasonCode: string;
    reasonLabel: string | null;
    memo: string | null;
    statusAtRequest: GroupBuyStatus;
    requestedAt: string;
    elapsed: string;
    dueAt: string;
    overdue: boolean;
    decisionBasis: {
      ordersAtRequest: number | null;
      ordersNow: number | null;
      ordersSinceRequest: number | null;
      quantityNow: number | null;
      amountNow: number | null;
      inquiries: { total: number | null; defectRelated: number | null } | null;
      preparedQuantity: number | null;
      sellThroughRate: number | null;
      soldOutInquiriesSinceRequest: number | null;
      originalEndAt: string | null;
      endsImmediatelyIfApproved: boolean | null;
      /** 요청 뒤 들어온 상품 문의 */
      productInquiries: {
        count: number;
        latest: Array<{
          inquiryId: number;
          createdAt: string;
          content: string;
        }>;
      } | null;
    } | null;
  } | null;
  extension: {
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
    days: number;
    reason: string | null;
    beforeEndAt: string;
    afterEndAt: string;
    beforeTotalDays: number;
    afterTotalDays: number;
    requestedAt: string;
    respondDeadlineAt: string;
    respondedAt: string | null;
    responseActorType: GroupBuyActorType | null;
    rejectReasonCode: string | null;
    rejectReasonLabel: string | null;
    rejectMemo: string | null;
  } | null;
  adminSuspension: {
    adminSuspensionId: number;
    kind: "NOTICE" | "EMERGENCY";
    clause: SuspensionReasonClause | null;
    clauseLabel: string | null;
    noticeBody: string;
    noticedAt: string;
    noticedByName: string | null;
    elapsedDays: number;
    executeScheduledAt: string;
    appealDeadlineAt: string;
    noticeRevisionNo: number | null;
    salesSinceNotice: { orders: number; amount: number } | null;
    appeal: {
      content: string;
      submittedAt: string;
      submittedByName: string | null;
      attachments: Array<{
        attachmentId: number;
        name: string;
        contentType: string;
        sizeBytes: number;
      }>;
    } | null;
    appealDeadlinePassed: boolean;
    /**
     * 인플루언서 의견 — 운영팀 채널 사전 통지 카드 뒤 인플루언서 답글(1021 기-21 · B2c).
     * main 신설 필드라 옛 배포 서버는 내리지 않는다(undefined). 카드가 없는 옛 통지 · 인플루언서 없는 공구는 null.
     */
    creatorOpinion?: {
      threadId: number;
      cardMessageId: number;
      /** 카드 뒤 인플루언서가 남긴 메시지 수 — 0이면 「미제출」 */
      replyCount: number;
    } | null;
  } | null;
  afterEnd: {
    fulfillment: {
      brandToCreator: FulfillmentCheck | null;
      creatorToBrand: FulfillmentCheck | null;
      targets: {
        brandToCreator: FulfillmentTarget;
        creatorToBrand: FulfillmentTarget;
      };
      dueAt: string | null;
      duePassed: boolean;
      autoConfirmOnTimeout: boolean;
      threadId: number | null;
      agreedAt: string | null;
      resolutionNote: string | null;
      resolvedAt: string | null;
      onHold: boolean;
    } | null;
    settlement: {
      stage: "WAITING" | "CONFIRMED" | "TRANSFERRED";
      stageSource: "PORT" | "DERIVED";
      blockers: Array<SettlementBlocker>;
      watch: { dueAt: string; elapsedDays: number; reached: boolean } | null;
      preview: {
        provisionalSalesAmount: number | null;
        rewardRates: Array<number>;
        rewardAmount: number | null;
      };
      /** 정산 상세로 가는 키(58 계획 5-23) — 정산이 아직 없으면 null */
      settlementId: number | null;
      /** STL-2609-006 — 정산이 아직 없으면 null */
      settlementNumber: string | null;
      /**
       * 정산이 있으면 정산 상태 라벨(정산 확인 중 · 조정 협의 · 지급 예정 · 지급 완료 · 분배 실패),
       * 없으면 「정산 대기」
       */
      stageLabel: string;
      /**
       * 단계 배지 톤 — 정산이 있으면 정산 상태 톤(정산 목록과 같은 값), 없으면 NEUTRAL(2026-11-15 백엔드 반영).
       * 옛 배포 서버는 내리지 않는다(undefined) — 그때만 라벨로 고른다
       */
      stageTone?: GroupBuyTone;
    } | null;
    orderClosure: {
      totalCount: number;
      closedCount: number;
      unclosedCount: number;
      unclosed: Array<{ stage: string; label: string; count: number }>;
      /** 종결 중 구매확정(반품·교환 거절 확정 포함) — 판매 모듈이 모르면 null */
      purchaseConfirmedCount: number | null;
      /** 종결 중 환불(결제 후 취소) — 판매 모듈이 모르면 null */
      refundedCount: number | null;
      /**
       * 주문 종결 시각(UTC 순간) — 정산 상세 `ordersClosedAt`과 같은 값. 정산이 아직 없으면 null ·
       * 옛 배포 서버는 내리지 않는다(undefined)(2026-11-15 백엔드 반영)
       */
      ordersClosedAt?: string | null;
    } | null;
    openIssue: {
      issueId: number;
      issueType: GroupBuyIssueType;
      issueTypeLabel: string;
      openerType: GroupBuyActorType;
      openedAt: string;
      threadId: number | null;
      /** 답변 대기 — 스레드의 마지막 글을 개설 측이 썼으면 true. 스레드나 글이 없으면 null */
      awaitingReply: boolean | null;
    } | null;
  } | null;
  closure: {
    closeType: GroupBuyCloseType;
    closeTypeLabel: string;
    endedAt: string;
    source: "REQUEST" | "ADMIN_NOTICE" | "ADMIN_EMERGENCY" | null;
    reasonLabel: string | null;
    reasonDetail: string | null;
    requester: {
      type: GroupBuyActorType;
      name: string;
      requestedAt: string;
    } | null;
    decidedByName: string | null;
    decisionReason: string | null;
    acceptedOrderCount: number | null;
    adminBasis: {
      kind: "NOTICE" | "EMERGENCY";
      clause: SuspensionReasonClause | null;
      emergencyReason: EmergencySuspensionReason | null;
      basisLabel: string;
      body: string;
      executionNote: string | null;
    } | null;
  } | null;
  /** 마지막 계약 해지 요청 — 운영팀이 요청 없이 해지했으면 요청 값이 null */
  contractTermination: {
    status: "PENDING" | "HANDLED" | "REJECTED";
    requesterType: "SELLER" | "CREATOR" | null;
    requesterName: string | null;
    reasonLabel: string | null;
    memo: string | null;
    requestedAt: string | null;
    /** 처리 대기만 */
    dueAt: string | null;
    /** 상대 동의를 확인하고 해지한 시각 */
    consentConfirmedAt: string | null;
    processedByName: string | null;
  } | null;
  permissions: {
    canApproveOpen: boolean;
    canRejectOpen: boolean;
    canHidePost: boolean;
    canUnhidePost: boolean;
    canNoticeSuspension: boolean;
    noticeUnavailableReason:
      | "STATUS"
      | "REQUEST_PENDING"
      | "NO_WINDOW_BEFORE_END"
      | null;
    canEmergencySuspend: boolean;
    canExecuteSuspension: boolean;
    canWithdrawSuspension: boolean;
    canApproveRequest: boolean;
    canRejectRequest: boolean;
    canOpenIssue: boolean;
    canConfirmSettlement: boolean;
  };
  history: Array<{
    eventType: string;
    actorType: GroupBuyActorType;
    actorDisplayName: string | null;
    detail: string | null;
    occurredAt: string;
    synthetic: boolean;
    revisionNo: number | null;
  }>;
  navigation: {
    prevGroupBuyId: number | null;
    nextGroupBuyId: number | null;
  } | null;
}

// ── 실행 요청 · 응답 ──────────────────────────────────

export interface ActionResponse {
  groupBuyId: number;
  status: GroupBuyStatus;
  statusLabel: string;
  postStatus: GroupBuyPostStatus;
  postStatusLabel: string;
  openAt: string | null;
  revisionAdvanced: boolean | null;
}

/** 게시물 판본(`AdminGroupBuyDto.PostRevisionItem`) — 차분은 서버가 계산하지 않는다 */
export interface PostRevision {
  revisionNo: number;
  /** 제출·재제출 | 승인 후 수정 */
  kind: "SUBMITTED" | "EDITED";
  title: string | null;
  content: string | null;
  createdAt: string;
  /** 운영자가 승인한 판 */
  approved: boolean;
  /** 현재·마지막 노출 중지의 기준 판 */
  hiddenBasis: boolean;
  /** 노출 중지 해제 판단에 쓴 판 */
  unhiddenBasis: boolean;
  /** 최근 직권 중단 통지의 기준 판 */
  noticeBasis: boolean;
  latest: boolean;
}

export interface NoticeOptions {
  today: string;
  appealDeadline: { default: string; min: string };
  executionDates: Array<{ date: string; selectable: boolean }>;
  latestExecutionBefore: string;
  available: boolean;
  unavailableReason: string | null;
}

export interface OpenRejectBody {
  reasonCode: PostRejectReason;
  detail: string;
}

export interface PostHideBody {
  reasonCode: PostHideReason;
  detail: string;
  observedRevisionNo: number | null;
}

/** 고친 글을 읽고도 노출 중지를 이어 간다 */
export interface PostKeepHiddenBody {
  reasonCode: PostHideReason;
  detail: string;
  expectedRevisionNo: number;
}

export interface SuspensionNoticeBody {
  clause: SuspensionReasonClause;
  executeScheduledAt: string;
  appealDeadlineAt: string;
  noticeBody: string;
}

export interface SuspensionWithdrawBody {
  reasonCode: SuspensionWithdrawReason;
  detail: string;
}

export interface EmergencySuspensionBody {
  emergencyReason: EmergencySuspensionReason;
  body: string;
}
