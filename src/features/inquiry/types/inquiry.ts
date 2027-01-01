import type { BaseParams, PageInfo } from "@/common/types";
import type { BrandCheckState } from "@/features/thread/types";

/** 저장되는 상태 2종. 처리중·종료는 두지 않는다(§17-1 운영 확정) */
export type InquiryStatus = "WAITING" | "ANSWERED";

/** 목록 탭 — ALL은 저장 상태가 아니다 */
export type InquiryStatusFilter = "ALL" | InquiryStatus;

/** 서버 조회 조건 — TO_ANSWER는 반품·교환 반려 이의를 뺀 답변 대기(기한이 빠른 순) */
export type InquiryStatusQuery = InquiryStatusFilter | "TO_ANSWER";

/** CS 분류 5종 — FAQ 카테고리와 enum을 공유한다(§17-2-1) */
export type CsCategoryCode = string;

export interface InquiryTypeOption {
  code: CsCategoryCode;
  label: string;
}

export interface InquiryListItem {
  inquiryId: number;
  type: CsCategoryCode;
  typeName: string;
  /** 제목 필드가 없다 — 목록은 내용을 한 줄 말줄임으로 보여준다 */
  content: string;
  writerName: string;
  createdAt: string;
  /** 미답변이면 null */
  answeredAt: string | null;
  /** 서버 계산값. 미답변이면 "아직 안 된 시간", 답변 건이면 "걸린 시간" — 항상 값이 있다 */
  elapsedText: string;
  /** 미답변 && 경과 3일 초과 */
  slaExceeded: boolean;
  status: InquiryStatus;
  /** 이용 정지 이의 신청 — 유형 이름이 「계정 이용 정지」로 온다 */
  sanctionAppeal: boolean;
  /** 반품 · 교환 반려 이의면 그 건 — 여기서 답하지 않는다 */
  claimId: number | null;
  /** 답변 기한 — 보통 문의는 영업일 24시간, 이의 · 정지 의견은 접수 + 3영업일 */
  dueAt: string;
  /** 브랜드에 확인을 요청한 문의만 */
  brandCheckState: BrandCheckState | null;
}

/** 상태 탭 건수 — 유형·검색어는 반영하고 상태 조건만 뺀 값 */
export interface InquiryStatusCounts {
  waiting: number;
  answered: number;
  all: number;
}

export interface InquiryListResponse {
  content: Array<InquiryListItem>;
  pageInfo: PageInfo;
  statusCounts: InquiryStatusCounts;
}

export interface InquiryListParams extends BaseParams {
  status: InquiryStatusQuery;
  /** null = 전체 유형 */
  type: CsCategoryCode | null;
  keyword: string;
  /** 소비자 상세(13)의 칩에서 넘어온 진입 — 그 소비자의 문의만. 화면 필터에는 없다("" = 전체) */
  userId: string;
}

/** 상세에 함께 넘기는 목록 필터 — 주문 · 클레임 상세가 쓴다. 1:1 문의 화면은 넘기지 않는다 */
export type InquiryDetailParams = Omit<InquiryListParams, "page" | "size">;

export interface InquiryThreadMessage {
  /** USER = 소비자, OPERATOR = 운영자(액센트 배경) */
  role: "USER" | "OPERATOR";
  authorName: string;
  sentAt: string;
  content: string;
  /** 소비자 메시지에만 존재, 최대 5장 */
  imageUrls: Array<string> | null;
}

export interface InquiryHistoryEvent {
  event: "RECEIVED" | "ANSWERED";
  occurredAt: string;
  /** 예: "소비자(김민서)" · "운영자(김운영)" */
  actorLabel: string;
}

/** 브랜드에 물은 글과 그 답 — 소비자에게 보이지 않는다 */
export interface BrandCheck {
  marketId: number;
  brandName: string;
  managerName: string | null;
  content: string;
  requestedByName: string | null;
  requestedAt: string;
  state: BrandCheckState;
  answerContent: string | null;
  answeredAt: string | null;
  threadId: number | null;
  messageId: number | null;
}

export interface BrandCheckRequest {
  marketId: number;
  content: string;
}

export interface BrandCheckResponse {
  /** 늘어난 답변 기한 */
  dueAt: string;
  brandCheck: BrandCheck;
}

export interface InquiryDetail {
  brandCheck: BrandCheck | null;
  /** 주문이 연결된 답변 대기 문의에서 한 번만 */
  canRequestBrandCheck: boolean;
  inquiryId: number;
  inquiryNumber: string;
  type: CsCategoryCode;
  typeName: string;
  status: InquiryStatus;
  slaExceeded: boolean;
  userId: number;
  userName: string;
  /** 앱에서 주문 없이도 문의할 수 있어 선택값이다 — 없으면 화면에 `—` */
  orderId: number | null;
  /** 반품 · 교환 반려 이의 — 여기서 답하지 않고 반품·교환에서 판정한다(AJ-24) */
  claimId: number | null;
  /** 이용 정지 이의 신청 */
  sanctionAppeal: boolean;
  sanctionId: number | null;
  /** 환불 계좌 안내 문의 */
  refundTaskId: number | null;
  dueAt: string;
  /** 지금 내용의 판 — 답변할 때 그대로 돌려준다 */
  versionAt: string;
  /** 문의에 걸린 건의 요약 */
  linked: {
    /** 주문에 든 줄 — 브랜드가 몇 곳인지 본다 */
    order: {
      orderNumber: string;
      lines: Array<{ marketId: number | null; brandName: string | null }>;
    } | null;
    /** 문의의 이의 건, 없으면 그 주문에서 진행 중인 건 */
    claim: { claimId: number } | null;
    sanction: {
      sanctionId: number;
      reasonLabel: string | null;
      suspendedAt: string;
      /** 무기한이면 null */
      endsOn: string | null;
      appealDeadlineAt: string | null;
      releasedAt: string | null;
    } | null;
  } | null;
  createdAt: string;
  /** 소비자가 글을 고친 때 — 고친 적이 없으면 null */
  contentModifiedAt: string | null;
  answeredAt: string | null;
  elapsedText: string;
  /** "미답변 경과" 또는 "응답 소요" — 서버가 상태에 맞는 라벨을 내려준다 */
  elapsedLabel: string;
  /** 답변완료 상태에서만 값이 있다 */
  operatorName: string | null;
  thread: Array<InquiryThreadMessage>;
  history: Array<InquiryHistoryEvent>;
}

export interface InquiryAnswerRequest {
  content: string;
  /** 읽은 문의의 판 — 그 뒤에 소비자가 고쳤으면 409 INQUIRY_CONTENT_CHANGED */
  readVersionAt: string;
}

export interface InquiryAnswerResponse {
  inquiryId: number;
  inquiryNumber: string;
  status: InquiryStatus;
  answeredAt: string;
  operatorName: string;
  unansweredCount: number;
}
