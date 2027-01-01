import type { PageInfo } from "@/common/types";

/**
 * 서버 `TermsType`(운영정책은 백엔드 58 4단계에서 추가).
 * **등록 후 문서 속성으로 고정**된다(§21-2)
 */
export type TermsType =
  | "TERMS_OF_SERVICE"
  | "PRIVACY_POLICY"
  | "ADVERTISING_CONSENT"
  | "MARKETING_CONSENT"
  | "OPERATION_POLICY";

/** 앱과 가입 화면이 읽는 문서 8개의 구분값 — 서버 `TermsDocumentKey` */
export type TermsDocumentKey =
  | "CONSUMER_TERMS"
  | "CONSUMER_MARKETING_CONSENT"
  | "CONSUMER_ADVERTISING_CONSENT"
  | "PARTNER_TERMS"
  | "STUDIO_TERMS"
  | "INFLUENCER_MARKETING_CONSENT"
  | "PRIVACY_POLICY"
  | "OPERATION_POLICY";

/**
 * 대상 4종 — 유형과 함께 **등록 후 고정**이다.
 *
 * 대상이 바뀌면 동의 대상 집단이 달라져 같은 문서로 볼 수 없다. 수정 경로를 만들지 말고
 * 문서를 새로 등록하게 해야 한다(§21-2).
 */
export type TermsTarget = "ALL" | "USER" | "BRAND" | "INFLUENCER";

/**
 * 문서 상태 4종. `NO_VERSION`은 아직 등록된 버전이 없는 문서다.
 *
 * `SUPERSEDED`(구버전)는 후속 **문서**로 대체된 문서 전체를 뜻한다 — 같은 문서 안에서
 * 교체된 지난 **버전**(`TermsVersionStatus.PAST`, "과거 버전")과 층이 다르므로
 * 두 용어를 섞지 말 것(§21-1).
 */
export type TermsDocumentStatus =
  | "EFFECTIVE"
  | "SCHEDULED"
  | "SUPERSEDED"
  | "NO_VERSION";

/** 버전 상태 4종 — 문서 상태와 다른 축이다 */
export type TermsVersionStatus =
  | "SCHEDULED"
  | "EFFECTIVE"
  | "PAST"
  | "CANCELED";

export interface TermsListItem {
  documentId: number;
  /** 예전 [문서 등록]으로 만든 문서는 null */
  documentKey: TermsDocumentKey | null;
  name: string;
  type: TermsType;
  typeName: string;
  target: TermsTarget;
  targetName: string;
  /** 접두 v 없는 값 — 폼 입력·검증에 쓴다 */
  versionNumber: string | null;
  /** 화면 표기용(`v3.1`) — 그대로 출력한다 */
  version: string | null;
  status: TermsDocumentStatus | null;
  statusName: string | null;
  effectiveDate: string | null;
  canRegisterNewVersion: boolean;
}

export interface TermsListResponse {
  content: Array<TermsListItem>;
  pageInfo: PageInfo;
  /** 서버가 아는 유형마다 한 줄 — 문서가 없어도 0으로 온다 */
  typeCounts: Array<{ type: TermsType | "ALL"; count: number }>;
}

/** 오른쪽 버전 목록 한 줄 */
export interface TermsVersionHistoryItem {
  versionId: number;
  versionNumber: string;
  version: string;
  effectiveDate: string;
  registrantName: string;
  registeredAt: string;
  status: TermsVersionStatus;
  statusName: string;
}

/**
 * 본문 형식(백엔드 `TermsContentFormat` · 12-03 수정요청 D-2).
 * HTML — 서버가 허용 태그만 남겨 저장한 HTML(이후 등록은 전부 이 형식) · TEXT — HTML 저장 이전 버전의 일반 텍스트.
 */
export type TermsContentFormat = "TEXT" | "HTML";

export interface TermsDocumentDetail {
  documentId: number;
  name: string;
  type: TermsType;
  typeName: string;
  target: TermsTarget;
  targetName: string;
  status: TermsDocumentStatus;
  statusName: string;
  versionNumber: string | null;
  version: string | null;
  effectiveDate: string | null;
  registrantName: string | null;
  /** 시행 원문 — **조회 전용이다.** 수정 API가 존재하지 않는다 */
  content: string | null;
  /** 시행 원문의 형식 — 표시 버전이 없으면 null */
  contentFormat?: TermsContentFormat | null;
  /** 보관 중인 과거 버전 수 — 동의 기록이 참조하므로 삭제하지 않는다 */
  pastVersionCount: number;
  /** 시행일 최신순 */
  versions: Array<TermsVersionHistoryItem>;
  canRegisterNewVersion: boolean;
}

export interface TermsVersionDetail {
  documentId: number;
  documentName: string;
  type: TermsType;
  typeName: string;
  target: TermsTarget;
  targetName: string;
  versionId: number;
  versionNumber: string;
  version: string;
  status: TermsVersionStatus;
  statusName: string;
  effectiveStartDate: string;
  /** 다음 버전 시행일의 하루 전 — 시행중·시행 예정이면 null */
  effectiveEndDate: string | null;
  content: string;
  contentFormat?: TermsContentFormat | null;
  registrantName: string;
  registeredAt: string;
  nextVersion: string | null;
  /** 교체일 = 다음 버전의 시행일 */
  replacedAt: string | null;
  /** 더 오래된 버전 */
  previousVersionId: number | null;
  /** 더 최신 버전 */
  nextVersionId: number | null;
  /** 이용자에게 불리한 변경(30일 전 고지 대상) — 2026-11-10 이전 등록 버전은 false */
  unfavorableChange: boolean;
  /** 고지일(등록일 · KST `YYYY-MM-DD`) — 2026-11-10 이전 등록 버전은 null */
  noticedOn: string | null;
  /** 등록을 취소한 때 · 운영자 — `CANCELED`만 */
  canceledAt: string | null;
  canceledByName: string | null;
}

/**
 * 본문 미리보기 응답 — `POST /admin/terms/content-preview`(12-03 수정요청 D-3).
 * 등록할 때와 같은 규칙으로 정리한 본문이다. 등록하면 이 값이 그대로 저장된다.
 */
export interface TermsContentPreviewResponse {
  content: string;
  contentFormat: TermsContentFormat;
}

/** 첫 버전 · 새 버전 등록 — 문서명·유형·대상은 문서 속성이라 보내지 않는다 */
export interface TermsVersionRegisterRequest {
  /** 접두 `v` 없이 숫자와 점만. 중복·역행은 서버가 검증한다 */
  versionNumber: string;
  /** 등록일 + 7일 이후(불리한 변경이면 + 30일 이후) — 서버가 다시 검사한다 */
  effectiveDate: string;
  /** 개정이면 필수. 첫 버전은 보내지 않는다 */
  unfavorableChange?: boolean;
  content: string;
  /** 소비자 이용약관 · 서비스 운영정책의 개정만 — 필수 · 100자 */
  revisionReason?: string;
}
