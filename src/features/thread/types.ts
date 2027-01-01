/*
  어드민 소통 스레드 — 백엔드 `AdminThreadDto`(api.admin.thread.dto)와 1:1.
  운영자 이름(`operatorName` · `doneByName` · `processedByName`)이 실리는 유일한 응답이다 —
  파트너센터 · 스튜디오 타입과 합치지 않는다(36 설계 0-4).
*/

/** 좌측 목록 탭 — `AdminChannelTab` */
export type AdminChannelTab = "BRAND" | "INFLUENCER" | "ISSUE";

/** 이슈 탭 seg — `AdminIssueState`. 종결 = 합의 ∪ 기한 만료 */
export type AdminIssueState = "OPEN" | "CLOSED";

/** `AdminChannelMemberStatus` — 인플루언서의 NORMAL은 서버가 ACTIVE로 맞춰 내린다 */
export type AdminChannelMemberStatus =
  | "ACTIVE"
  | "DORMANT"
  | "SUSPENDED"
  | "WITHDRAWN";

export type CreatorBusinessType = "BUSINESS" | "INDIVIDUAL";

export type ParticipantType = "SELLER" | "CREATOR" | "ADMIN";

export type MessageType = "TEXT" | "SYSTEM";

/**
 * 백엔드 `MessageCardType`(origin/main). 1021 이후 6종(계약 동의 확인 · 해지 결과 · 직권 중단 통지 ·
 * 조정 철회 · 정지 · 정지 해제)은 개발 서버 미배포 — 모르는 값이 와도 렌더러가 제목만 그린다.
 */
export type MessageCardType =
  | "CONTRACT_RESEND_REQUEST"
  | "CONTRACT_ADMIN_CANCELED"
  /** 계약 취소 · 해지 동의 확인(기-06 · 20a A8 ②) — 요청하지 않은 쪽 채널 · 버튼 없음 */
  | "CONTRACT_CLOSE_CONSENT_REQUEST"
  /** 계약 해지 처리됨(기-05) — 양측 채널 */
  | "CONTRACT_TERMINATED"
  /** 직권 중단 사전 통지 · 소명 요청(기-21 · 20a A8 ①) — 양측 채널 · 버튼 없음 */
  | "GROUP_BUY_SUSPENSION_NOTICE"
  | "SETTLEMENT_ADJUSTMENT_OPENED"
  | "SETTLEMENT_ADJUSTMENT_REQUEST"
  | "SETTLEMENT_ADJUSTMENT_COUNTER"
  | "SETTLEMENT_ADJUSTMENT_ACCEPTED"
  | "SETTLEMENT_ADJUSTMENT_REJECTED"
  | "SETTLEMENT_ADJUSTMENT_DEADLINE_NOTICE"
  | "SETTLEMENT_ADJUSTMENT_AGREED"
  | "SETTLEMENT_ADJUSTMENT_EXPIRED"
  /** 요청자 철회 · 원래 금액 확정(기-14) */
  | "SETTLEMENT_ADJUSTMENT_WITHDRAWN"
  /** 계정 이용 정지(20a A7) — 그 아래 답글이 곧 소명이다 */
  | "ACCOUNT_SUSPENDED"
  | "ACCOUNT_SUSPENSION_RELEASED"
  /** 1:1 문의의 「브랜드 확인 요청」(20a A9) */
  | "CONSUMER_INQUIRY_CHECK"
  /** 전체 메시지(20a A9) */
  | "OPERATOR_BROADCAST"
  /** 연결 요청 수락 첫 카드 · 제안서 카드(12-20 5-6) — 어드민은 제목만 읽기 전용(내용은 내려오지 않는다) */
  | "CONNECTION_REQUEST_ACCEPTED"
  | "PROPOSAL_SENT"
  | "PROPOSAL_ACCEPTED"
  | "PROPOSAL_REJECTED"
  | "PROPOSAL_CANCELED"
  /** 스레드 자동 안내(12-10 2-4 · 12-20 E2 ~ E16) — 문장은 `event.text` */
  | "THREAD_EVENT";

export type MessageCardTone = "WARNING" | "NEUTRAL";

export type MessageCardActionState = "PENDING" | "DONE" | "CLOSED";

/** `ThreadKind` — 공구 3자 스레드 두 종류는 폐기 이력(메시지 API 403) */
export type ThreadKind =
  | "CONNECTION"
  | "GROUP_BUY_ISSUE"
  | "GROUP_BUY_FULFILLMENT"
  | "SETTLEMENT_ADJUSTMENT";

/** 협의 상태 — OPEN(협의 중) · AGREED(합의) · EXPIRED(기한 만료) · WITHDRAWN(요청 철회 · 기-14) */
export type AdjustmentStatus = "OPEN" | "AGREED" | "EXPIRED" | "WITHDRAWN";

/**
 * 서버 톤 문자열(INFO · SUCCESS · NEUTRAL · WARNING …) — 배지 색은 `utils/tone.ts`가
 * 앱 배지 변형으로 옮긴다. 값이 늘어도 화면이 깨지지 않게 문자열로 받는다.
 */
export type ServerTone = string;

export type SettlementParty = "SELLER" | "CREATOR";

// ── 첨부 ───────────────────────────────────────────────────────────────

export type AttachmentType = "IMAGE" | "VIDEO" | "DOCUMENT";

/** 메시지에 붙은 첨부는 사실상 UPLOADED만 온다. REJECTED는 complete 응답의 값이다 */
export type AttachmentStatus = "PENDING" | "UPLOADED" | "REJECTED";

export interface AttachmentSummary {
  attachmentId: number;
  status: AttachmentStatus;
  attachmentType: AttachmentType;
  /** CDN URL — 미리보기(이미지 · 영상)에만 쓴다. 저장은 download API로 매번 서명받는다 */
  fileUrl: string | null;
  originalName: string;
  extension: string;
  sizeBytes: number;
  durationSeconds: number | null;
  sortOrder: number | null;
}

export interface PresignRequest {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface PresignResponse {
  attachmentId: number;
  uploadUrl: string;
  /** PUT의 Content-Type이 이 값과 다르면 S3가 서명 불일치로 거부한다 */
  requiredContentType: string;
  expiresInSeconds: number;
}

export interface AttachmentDownloadResponse {
  attachmentId: number;
  /** 원본 파일명으로 저장되도록 Content-Disposition이 서명된 URL — 5분 만료, 받은 즉시 쓴다 */
  downloadUrl: string;
  originalName: string;
  sizeBytes: number;
  expiresInSeconds: number;
}

// ── 목록 · 배지 ─────────────────────────────────────────────────────────

/** 이슈 탭 행 — 정산 조정 협의(44 이슈 스레드 설계서 4-1). 행의 name = 공구명 */
export interface IssueListItem {
  adjustmentId: number;
  status: AdjustmentStatus;
  statusLabel: string;
  /** 운영자 기준 — 응답 대기 · 합의 · 금액 변경 · 기한 만료 · 원래 금액 */
  badgeLabel: string;
  badgeTone: ServerTone;
  /** 「{브랜드명} × {쇼룸명} · 정산 조정 요청」 */
  subtitle: string;
  settlementId: number;
  settlementNumber: string;
  groupBuyId: number;
  marketId: number;
  brandName: string;
  creatorId: number;
  showroomName: string;
  deadlineAt: string;
  /** D-N — 종결 뒤 null */
  remainingBusinessDays: number | null;
  /** [진행 중] 답할 쪽 이름 */
  responderName: string | null;
  /** [합의] 합의 금액 */
  agreedRewardAmount: number | null;
  /** [종료] 종료 시각 */
  closedAt: string | null;
}

export interface ChannelListItem {
  threadId: number;
  tab: AdminChannelTab;
  /** 브랜드명 · 쇼룸명 · (이슈) 공구명 */
  name: string;
  imageUrl: string | null;
  /** BRD-{마켓 ID} · INF-{크리에이터 ID} — 이슈 행은 null */
  memberNo: string | null;
  memberId: number | null;
  /** [브랜드] 보조 줄 「담당 {이름}」 */
  managerName: string | null;
  /** [인플루언서] 보조 줄 「사업자」 · 「개인」 */
  businessType: CreatorBusinessType | null;
  memberStatus: AdminChannelMemberStatus | null;
  /** 카드가 마지막이면 카드 제목, 첨부만이면 「사진」 · 「파일 3개」 */
  lastMessagePreview: string | null;
  /** true면 미리보기 앞에 「운영팀: 」을 붙인다 */
  lastMessageByOperator: boolean;
  lastMessageAt: string | null;
  /** 운영팀 공용 안 읽은 수 — 이슈 행은 항상 0 */
  unreadCount: number;
  /** 탈퇴 회원 · 이슈 행은 false(열람만) */
  writable: boolean;
  /**
   * 「소명 미확인」 — 정지 회원이 정지 카드 뒤에 보낸 말풍선을 운영팀이 아직 읽지 않았다.
   * true인 채널을 서버가 맨 위에 고정한다(20a A7). 개발 서버(main 미배포)는 이 필드가 없다 — 참일 때만 쓴다.
   */
  appealUnconfirmed: boolean;
  /** 「답할 것」 — 답하지 않은 요청이 있거나, 사람이 쓴 마지막 글이 상대 글이다 */
  awaiting: boolean;
  /** 기다리기 시작한 때 */
  awaitingSince: string | null;
  /** 가장 오래 기다린 요청 */
  awaitingRequest: AwaitingRequest | null;
  issue: IssueListItem | null;
}

export interface AwaitingRequest {
  messageId: number;
  label: string;
  targetName: string | null;
}

/** 「답할 것」과 확인 완료 — [확인 완료]는 awaiting일 때, [확인 취소]는 confirmed일 때 */
export interface AwaitingState {
  awaiting: boolean;
  awaitingSince: string | null;
  confirmed: boolean;
  confirmedAt: string | null;
  confirmedByName: string | null;
}

export interface TabSummary {
  /** 그 탭 전 채널의 운영팀 기준 안 읽은 메시지 수 */
  unreadCount: number;
  /** 운영팀 확인을 기다리는 재발송 요청 카드 수 */
  pendingCardCount: number;
  /** 「답할 것」 채널 수 — 탭 숫자. 이슈 탭에는 없다 */
  awaitingCount?: number;
}

export interface IssueTabSummary extends TabSummary {
  /** 진행 중(OPEN) 협의 수 — seg 숫자 */
  openCount: number;
  /** 종결(AGREED · EXPIRED) 협의 수 — seg 숫자 */
  closedCount: number;
}

export interface ThreadSummary {
  brand: TabSummary;
  influencer: TabSummary;
  issue: IssueTabSummary;
}

export interface ChannelListQuery {
  tab: AdminChannelTab;
  /** 이슈 탭에서만 보낸다 */
  state?: AdminIssueState;
  keyword?: string;
  page: number;
  size: number;
}

// ── 헤더 · 정보 바 · 이슈 패널 ───────────────────────────────────────────

/** ① 정보 — 브랜드와 인플루언서가 채우는 칸이 다르다. 해당 없는 값은 null */
export interface ChannelProfile {
  managerName: string | null;
  managerContact: string | null;
  businessType: CreatorBusinessType | null;
  /** 저장 값이 없어 항상 null */
  taxType: string | null;
  businessEmail: string | null;
  instagramUrl: string | null;
  joinedAt: string | null;
}

/** ② 진행 중 — null은 0이 아니라 「집계할 수 없음」이다. 그 행을 그리지 않는다 */
export interface ChannelProgress {
  contractSigning: number | null;
  contractConcluded: number | null;
  groupBuyOngoing: number | null;
  groupBuyEnded: number | null;
  /** 중단 예정 공구 수 — 직권 중단 사전 통지 뒤 집행 · 철회 전. 개발 서버(main 미배포)는 없다 */
  groupBuySuspensionScheduled?: number | null;
  /** 미정산 건수 — 회원 상세 탈퇴 조건 「미정산」과 같은 숫자(main). 옛 서버는 브랜드도 null */
  unsettledCount: number | null;
  connectedBrandCount: number | null;
}

/**
 * 정보 바의 정지 사유 · 일시 — 열린 정지 행 그대로(`AdminThreadDto.OpenSanction`).
 * `suspendedAt`은 처리 시각 · `appealDeadlineAt`은 KST로 계산한 기한 — 둘 다 UTC 순간(`…Z`). `endsOn`은 KST 날짜.
 */
export interface OpenSanction {
  reasonCode: string;
  reasonLabel: string;
  reasonDetail: string | null;
  suspendedAt: string;
  /** 정지 종료일(포함) — 다음 날 00:00 자동 해제. null = 기간 없음 */
  endsOn: string | null;
  appealDeadlineAt: string | null;
}

export interface OpenIssueThread {
  threadId: number;
  /** SETTLEMENT_ADJUSTMENT만 이슈 탭으로 이동한다 — 나머지는 폐기 이력(메시지 403) */
  kind: ThreadKind;
  groupBuyId: number | null;
  groupBuyTitle: string | null;
}

export interface IssueProposal {
  proposalId: number;
  seq: number;
  rewardAmount: number;
  proposerType: SettlementParty;
  proposerName: string;
  /** 답할 쪽 이름 */
  responderName: string;
  status: string;
}

/** 요청 · 제안 한 줄 — 「소연 쇼룸 요청 09.04 · 180,528원 · +30,000」 */
export interface IssueProposalRow {
  proposalId: number;
  /** 처음 한 번은 요청, 그 뒤는 제안 */
  kind: "REQUEST" | "PROPOSAL";
  proposerName: string;
  rewardAmount: number;
  /** 원래 금액과의 차이 — 줄면 음수 */
  difference: number;
  proposedAt: string;
}

export interface IssueSettlement {
  settlementId: number;
  settlementNumber: string;
  /** 정산 보류 · 전액 / 보류 해제 · 금액 변경 / 보류 해제 · 금액 변경 없음 */
  holdLabel: string;
  holdTone: ServerTone;
  originalRewardAmount: number;
  currentProposal: IssueProposal | null;
  /** 요청과 제안 전부 — 들어온 순서 */
  proposals: Array<IssueProposalRow>;
  agreedRewardAmount: number | null;
  finalRewardAmount: number | null;
  finalCreatorNetAmount: number | null;
}

export interface IssueStep {
  /** REQUESTED · OPEN · AGREED · CLOSED */
  key: string;
  label: string;
  /** DONE · CURRENT · TODO · SKIPPED(만료 — 합의 · 반영이 없었다, 완료처럼 그리지 않는다) */
  state: string;
  note: string | null;
}

export interface IssueLinks {
  /** 그 쌍의 브랜드–인플루언서 스레드 — 대화가 지워졌으면(연결이 끊긴 지 1년) null */
  pairThreadId: number | null;
  settlementId: number;
  marketId: number;
  creatorId: number;
  brandChannelThreadId: number | null;
  creatorChannelThreadId: number | null;
}

export interface IssuePanel {
  adjustmentId: number;
  status: AdjustmentStatus;
  statusLabel: string;
  badgeLabel: string;
  badgeTone: ServerTone;
  settlement: IssueSettlement;
  groupBuy: { groupBuyId: number; groupBuyNumber: string; title: string };
  contract: { contractId: number; contractNumber: string } | null;
  brand: { marketId: number; name: string };
  influencer: { creatorId: number; name: string };
  /** 처음 요청한 쪽 */
  requesterType: SettlementParty;
  openedAt: string;
  deadlineAt: string;
  remainingBusinessDays: number | null;
  closedAt: string | null;
  steps: Array<IssueStep>;
  links: IssueLinks;
  /** 두 사람의 스레드를 본 기록 — 최근 순 */
  threadViews: Array<ThreadView>;
}

/** `ThreadViewReason` — 앞 둘은 이슈에서, 다음 셋은 「스레드」에서, 나머지는 어디서나 */
export type ThreadViewReason =
  | "AMOUNT_CHECK"
  | "INQUIRY_SUPPORT"
  | "TERMINATION_CHECK"
  | "FIXED_FEE_CHECK"
  | "SANCTION_APPEAL_CHECK"
  | "FRAUD_INVESTIGATION"
  | "AUTHORITY_COOPERATION";

export interface ThreadView {
  operatorName: string;
  reason: ThreadViewReason;
  reasonLabel: string;
  viewedAt: string;
}

/** 사유를 고르고 연 스레드 — `expiresAt`까지만 메시지와 첨부를 읽는다 */
export interface ViewSession {
  threadId: number;
  expiresAt: string;
  threadViews: Array<ThreadView>;
}

/** 찾은 스레드 · 최근에 본 스레드 한 줄 */
export interface PairThreadItem {
  threadId: number;
  brandName: string;
  showroomName: string;
  groupBuyTitles: Array<string>;
  connected: boolean;
  disconnectedAt: string | null;
  lastView: ThreadView | null;
}

/** 브랜드와 인플루언서 스레드의 오른쪽 정보 */
export interface PairInfo {
  marketId: number;
  brandName: string;
  creatorId: number;
  showroomName: string;
  connected: boolean;
  connectedAt: string | null;
  disconnectedAt: string | null;
  /** 대화를 지우는 날(KST 날짜) */
  deletesOn: string | null;
  brandChannelThreadId: number | null;
  creatorChannelThreadId: number | null;
  /** 진행 중인 계약 · 공구 · 정산을 한 목록으로 */
  groupBuys: Array<OngoingItem>;
  threadViews: Array<ThreadView>;
}

export interface ChannelInfo {
  threadId: number;
  /** 이슈 패널에서 들어온 브랜드–인플루언서 1:1 스레드는 null */
  tab: AdminChannelTab | null;
  name: string;
  imageUrl: string | null;
  memberNo: string | null;
  memberId: number | null;
  memberStatus: AdminChannelMemberStatus | null;
  writable: boolean;
  profile: ChannelProfile | null;
  progress: ChannelProgress | null;
  /**
   * [정지 회원] 열린 정지의 사유 · 일시 — 정지 행이 없으면 null.
   * 개발 서버(main 미배포)는 이 필드가 없다(undefined) — 없으면 사유 줄을 그리지 않는다.
   */
  sanction?: OpenSanction | null;
  openIssueThreads: Array<OpenIssueThread> | null;
  issue: IssuePanel | null;
  pair: PairInfo | null;
  /** [운영팀 채널] 「답할 것」과 확인 완료 — 그 밖의 스레드는 null */
  awaiting: AwaitingState | null;
  /** [운영팀 채널] 진행 중인 일 — 그 밖의 스레드는 null */
  ongoing: Ongoing | null;
  /** [탈퇴 회원의 운영팀 채널] 탈퇴한 때와 대화가 지워지는 날 — 그 밖은 null */
  withdrawal: {
    withdrawnAt: string;
    /** KST 날짜 */
    deletesOn: string;
    deletedAt: string | null;
  } | null;
}

/** `AdminThreadDto.Ongoing` — 빈 묶음은 제목째 그리지 않는다 */
export interface Ongoing {
  requests: Array<OngoingItem>;
  contracts: Array<OngoingItem>;
  groupBuys: Array<OngoingItem>;
  settlements: Array<OngoingItem>;
}

export interface OngoingItem {
  id: number;
  /** 공구명. 요청이면 요청 이름 */
  title: string;
  /** 상대 이름 — 요청은 null */
  counterpart: string | null;
  /** 단계 코드 — 요청이면 요청 유형 */
  stage: string;
  stageLabel: string | null;
  dueAt: string | null;
  /** [정산] 지급일(KST 날짜) */
  payDate: string | null;
  /** [계약] 이용 정지로 멈췄을 때 — 기한 대신 적는다 */
  note: string | null;
}

// ── 메시지 ────────────────────────────────────────────────────────────

/** 정산 조정 카드의 사실(생성 시점 스냅샷) — 카드 종류마다 채워지는 칸이 다르다 */
export interface AdjustmentDetail {
  settlementId?: number;
  settlementNumber?: string;
  groupBuyId?: number;
  adjustmentId?: number;
  proposalId?: number;
  seq?: number;
  proposerType?: SettlementParty;
  proposerName?: string;
  originalRewardAmount?: number;
  rewardAmount?: number;
  reason?: string;
  deadlineAt?: string;
  responderType?: SettlementParty;
  responderName?: string;
  respondedAt?: string;
  finalRewardAmount?: number;
  /** [합의] 동의한 쪽 — [철회] 카드는 1릴리스 동안 철회한 쪽도 여기에 담긴다(withdrawnByType을 먼저 읽는다) */
  agreedByType?: SettlementParty;
  agreedByName?: string;
  /** [합의 · 만료 · 철회] 종결 시각 */
  closedAt?: string;
  /** [철회] 요청을 철회한 쪽(백엔드 58 5-10) */
  withdrawnByType?: SettlementParty;
  withdrawnByName?: string;
}

/**
 * 계정 이용 정지 · 해제 카드의 사실(`MessageCardResponse.SanctionDetail`) — 1017 이후 카드에만.
 * 기간 넷(`endsOn` · `autoReleaseAt` · `periodDays` · `appealDeadlineAt`)은 1021 이후 정지 카드에만 있다.
 * `endsOn`은 KST 날짜(입력), `autoReleaseAt` · `appealDeadlineAt`은 KST로 계산한 기한을 UTC로 바꾼 값(`…Z`).
 */
export interface SanctionDetail {
  /** BRAND · CREATOR */
  memberType?: string;
  reasonCode?: string;
  reasonLabel?: string;
  /** 상세 사유 · 해제 메모 — 운영자가 적은 경우만 */
  reasonDetail?: string;
  /** [정지 카드] 지급 정지 사유인가 — 정산 줄 문구가 갈린다 */
  payoutHeld?: boolean;
  endsOn?: string;
  /** 종료일 다음 날 00:00 */
  autoReleaseAt?: string;
  /** 정지일 · 종료일 포함 일수 */
  periodDays?: number;
  appealDeadlineAt?: string;
}

/** 안내 카드 종류 — 고정 문구를 이 값으로 고른다(`NoticeDetail.kind`) */
export type NoticeKind = "CANCEL" | "TERMINATE" | "ADMIN_SUSPENSION";

/**
 * 계약 취소 · 해지 동의 확인 · 해지 결과 · 직권 중단 사전 통지 카드의 사실(`MessageCardResponse.NoticeDetail` · 1021).
 * 버튼이 없다 — 동의 · 소명은 답글로 받고 결정은 각 관리 화면에서 한다.
 * `executeScheduledAt` · `appealDeadlineAt`은 운영자가 M6에서 넣은 값이다 — 다른 시각과 같이 UTC 순간(`…Z`)으로 온다.
 */
export interface NoticeDetail {
  /** 모르는 값이 와도 깨지지 않게 문자열로 받는다 */
  kind?: NoticeKind | string;
  /** 당사자에게 그대로 보이는 설명 — 요청 메모 · 해지 설명 · 통지 본문 */
  body?: string;
  /** [해지 결과] 생성된 공구가 함께 종결됐는가 */
  groupBuyClosed?: boolean;
  groupBuyId?: number;
  groupBuyNumber?: string;
  /** [직권 중단] 근거 호 코드(ART17_1_LAW 등) */
  reasonClause?: string;
  reasonClauseLabel?: string;
  executeScheduledAt?: string;
  /** [직권 중단] 소명 · 의견 기한 — 양측 같은 기한 */
  appealDeadlineAt?: string;
  counterpartyNoticed?: boolean;
  /** [직권 중단] 이 채널의 상대 당사자 — 옛 카드 · 상대 없음이면 없다 */
  counterpartyType?: SettlementParty;
  counterpartyName?: string;
  /** [해지 동의] 공구의 지금 상태 이름 — 공구가 아직 만들어지지 않았으면 없다(12-20 Z-6) */
  groupBuyStatusLabel?: string;
}

/** 「소비자 문의 확인」 카드의 사실(`MessageCardResponse.InquiryCheckDetail`) */
export interface InquiryCheckDetail {
  inquiryId?: number;
  orderNumber?: string;
  groupBuyTitle?: string;
  items: Array<{
    deliveryGroupId?: number;
    productName: string;
    optionName?: string;
    quantity: number;
  }>;
  /** 운영자가 쓴 글 */
  body?: string;
  state: BrandCheckState;
  answeredAt?: string;
  closeReason?: "CONSUMER_ANSWERED" | "INQUIRY_DELETED";
}

/** REQUESTED 확인 중 · ANSWERED 답변 도착 · CLOSED 브랜드의 답 없이 끝남 */
export type BrandCheckState = "REQUESTED" | "ANSWERED" | "CLOSED";

/** 값이 있는 필드만 내려온다(카드 종류마다 키가 다르다) */
export interface CardDetail {
  /** [재발송 요청 · 동의 확인] 요청한 쪽 */
  requesterType?: SettlementParty;
  requesterName?: string;
  requestedAt?: string;
  /** [직권 취소 · 해지 · 동의 확인 · 직권 중단 · 정지] 사유 문장 */
  reasonLabel?: string;
  processedAt?: string;
  processedByName?: string;
  notifiedBothParties?: boolean;
  adjustment?: AdjustmentDetail;
  sanction?: SanctionDetail;
  notice?: NoticeDetail;
  inquiryCheck?: InquiryCheckDetail;
  broadcast?: { broadcastId?: number; content: string };
}

export interface CardAction {
  /** RESEND_NOTICE · ADJUSTMENT_RESPOND */
  type: string;
  state: MessageCardActionState;
  /** [재발송 완료 알림 보내기]를 누를 수 있는가 */
  canExecute: boolean;
  doneAt: string | null;
  doneByName: string | null;
  noticeMessageId: number | null;
  /** [정산 조정] 결과 문구 — 동의 · 반대 · 다른 금액 제안으로 응답됨 · 기한 만료 */
  resultLabel: string | null;
  respondable: boolean;
}

/** `ThreadEventDetail` — 스레드 자동 안내 한 줄(어드민은 양쪽 공통 문장) */
export interface ThreadEventDetail {
  /** 「CONTRACT_SIGNED」 · 「CONTRACT_TERMINATION_REJECTED」 … — 화면은 가르지 않고 문장만 쓴다 */
  eventCode: string;
  /** 어느 쪽이든 할 일이 남은 안내인가 */
  actionable: boolean;
  text: string | null;
  /** 그 밖의 운영팀 채널 안내는 null */
  linkType: "CONTRACT" | "GROUP_BUY" | "SETTLEMENT" | "CHANGE_REQUEST" | null;
  linkId: number | null;
  linkNumber: string | null;
}

export interface MessageCard {
  cardType: MessageCardType;
  title: string;
  tone: MessageCardTone;
  contractId: number | null;
  contractNumber: string | null;
  groupBuyTitle: string | null;
  detail: CardDetail | null;
  action: CardAction | null;
  /** [스레드 자동 안내]만 — 그 밖의 카드는 null */
  event: ThreadEventDetail | null;
}

export interface MessageItem {
  messageId: number;
  messageType: MessageType;
  senderType: ParticipantType;
  /** 운영팀의 말풍선인가(운영자 개인이 아니라 팀 기준) — 카드는 항상 false */
  mine: boolean;
  /** 상대 말풍선의 이름(브랜드명 · 쇼룸명) — 운영팀 메시지는 null */
  senderName: string | null;
  /** 「운영팀 · {이름}」 — 시스템 발신이면 null */
  operatorName: string | null;
  /** 「자동 안내」 태그 — 어드민에만 보인다 */
  autoNotice: boolean;
  content: string | null;
  attachments: Array<AttachmentSummary>;
  card: MessageCard | null;
  createdAt: string;
  /** 글 위에 붙는 요청 이름 · 대상과 완료 표시 — 요청이 아니면 null */
  request: MessageRequest | null;
  /** 어느 요청 · 카드에 답한 글인가 */
  replyTo: {
    messageId: number;
    label: string;
    targetName: string | null;
  } | null;
}

export type MessageTargetType =
  | "PRODUCT"
  | "PRODUCT_INQUIRY"
  | "CONTRACT"
  | "GROUP_BUY"
  | "POST"
  | "CLAIM";

export interface MessageRequest {
  label: string;
  targetType: MessageTargetType | null;
  targetId: number | null;
  targetName: string | null;
  targetNumber: string | null;
  completion: {
    /** REPLIED 답변 · HANDLED 관리 화면에서 처리 · CONFIRMED 확인 완료 */
    type: "REPLIED" | "HANDLED" | "CONFIRMED";
    completedAt: string;
    operatorName: string | null;
    /** 「계약을 취소함」 */
    resultLabel: string | null;
    answerMessageId: number | null;
  } | null;
}

export interface MessageListResponse {
  /** 최신순 */
  content: Array<MessageItem>;
  nextCursor: number | null;
  hasNext: boolean;
  /** 상대가 마지막으로 읽은 메시지 번호 — 읽은 적 없으면 null */
  counterpartLastReadMessageId: number | null;
}

export interface SendMessageRequest {
  /** 멱등키 — 재전송은 같은 값으로 */
  clientMessageId: string;
  content?: string;
  attachmentIds?: Array<number>;
  /** 답하는 요청 — 보내면 그 요청이 완료된다 */
  replyToMessageId?: number;
}

export interface ResendNoticeResponse {
  /** true면 다른 요청이 먼저 보냈다 — 이번 호출은 아무것도 보내지 않았다 */
  alreadyNotified: boolean;
  card: MessageItem;
  notice: MessageItem | null;
}

// ── 화면 로컬 상태 ──────────────────────────────────────────────────────

/** 전송 중인 첨부 — 서버에 저장되기 전까지만 존재한다 */
export interface OutgoingAttachment {
  localId: string;
  file: File;
  attachmentType: AttachmentType;
  progress: number;
  /** 업로드 · 검증이 끝난 첨부. 재전송 때 다시 올리지 않는다 */
  summary?: AttachmentSummary;
}

/** 답변할 요청 카드 */
export interface ReplyTarget {
  messageId: number;
  title: string;
}

/** 아직 서버에 저장되지 않은 운영자 메시지 — 실패해도 [다시 보내기]/[지우기] 전까지 남는다 */
export interface OutgoingMessage {
  threadId: number;
  /** 어느 요청에 대한 답변인지 */
  reply: ReplyTarget | null;
  clientMessageId: string;
  content: string | null;
  attachments: Array<OutgoingAttachment>;
  status: "sending" | "failed";
  error?: string;
  createdAt: string;
}
