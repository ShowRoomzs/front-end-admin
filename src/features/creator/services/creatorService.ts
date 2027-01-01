import { apiInstance } from "@/common/lib/apiInstance";
import type { BaseParams, PageInfo } from "@/common/types";
import type { PreviousRejection } from "@/features/review/types";
import type { CREATOR_APPLICATION_STATUS } from "@/features/creator/constants/params";

export type CreatorApplicationStatus =
  keyof typeof CREATOR_APPLICATION_STATUS | null; // null은 전체 조회

/** 목록 검색 조건 — 백엔드 CreatorApplicationSearchCondition + PagingRequest와 1:1 */
export interface CreatorApplicationParams extends BaseParams {
  status: CreatorApplicationStatus;
  /** 계정 이름(닉네임)·계정 아이디 부분 일치 OR 검색 */
  keyword: string;
}

export type SnsType = "INSTAGRAM" | "TIKTOK" | "X" | "YOUTUBE";

/** 목록 행 — 백엔드 CreatorApplicationResponse와 1:1 */
export interface CreatorApplicationInfo {
  applicationId: number;
  /**
   * 이름은 activityName이지만 실체는 **소비자 계정 닉네임**이다
   * (백엔드: `ca.getUser().getNickname()`). 활동명은 신청서가 수집하지 않는다(§9-1·§3-4).
   *
   * 화면에는 목록·상세 어디에도 노출하지 않는다. 응답에 실제로 담겨 오는 값이라
   * 계약 문서용으로 타입에만 남겨 둔다.
   */
  activityName: string | null;
  /**
   * 본인확인 실명 — 목록 컬럼(§9-1)에 필요하지만 **백엔드 CreatorApplicationResponse에
   * 아직 없다**. 필드가 추가되면 그대로 표시되도록 옵셔널로 열어 둔다(그전까지 "—").
   */
  realName?: string | null;
  email: string | null;
  snsType: SnsType;
  channelUrl: string;
  /** 주요 식별 컬럼 (기능요구사항 §9-1) */
  accountId: string;
  /** 반려 시 파기되어 null */
  followerCount: number | null;
  appliedAt: string;
  /** 검토 기한(신청 + 3영업일 23:59:59). 처리한 신청은 null */
  dueAt: string | null;
  processedAt: string | null;
  status: CreatorApplicationStatus;
  rejectReason: string | null;
}

/** 상태별 건수 — 검색어는 반영, 상태 필터는 미반영 */
export interface CreatorApplicationStatusCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

/** 목록 응답 — 백엔드 CreatorApplicationListResponse와 1:1 */
export interface CreatorApplicationListResponse {
  content: Array<CreatorApplicationInfo>;
  pageInfo: PageInfo;
  statusCounts: CreatorApplicationStatusCounts;
}

/**
 * 반려 사유 유형 — 백엔드 CreatorRejectionReasonType과 1:1.
 *
 * 브랜드(seller)의 RejectionReason과는 **별개 enum**이다. 브랜드는 서류 중심,
 * 인플루언서는 채널·실적 중심이라 값이 하나도 겹치지 않는다(기능요구사항 §9-4).
 */
export type CreatorRejectionReasonType =
  | "CHANNEL_PERFORMANCE_UNVERIFIABLE"
  | "IDENTITY_INFO_MISMATCH"
  | "SUSPECTED_FAKE_FOLLOWERS"
  | "OTHER";

export type CreatorProcessingHistoryType =
  "APPLICATION_RECEIVED" | "APPLICATION_APPROVED" | "APPLICATION_REJECTED";

export interface CreatorProcessingHistoryItem {
  type: CreatorProcessingHistoryType;
  label: string;
  processedAt: string | null;
  /** 승인/반려 시에만 */
  processorEmail: string | null;
}

/**
 * 상세 — 백엔드 CreatorApplicationDetailResponse와 1:1.
 *
 * 반려(REJECTED) 건은 14일 동안 그대로 내려오고, 파기 뒤(personalDataPurgedAt)에는 실명·생년월일·
 * 팔로워 수·업무 이메일·마케팅 동의가 null이다. 연락처는 서버에 단방향 해시로만 남고, 응답에는 해시 대신 그 해시로 찾은
 * 이전 반려 이력(previousRejections)이 온다(12-03 수정요청 A-2 · A-5).
 * 계정 아이디·채널 주소는 공개 식별자라 반려 후에도 파기하지 않는다.
 */
export interface CreatorApplicationDetailInfo {
  applicationId: number;
  status: Exclude<CreatorApplicationStatus, null>;
  appliedAt: string;
  /** 검토 기한(신청 + 3영업일 23:59:59). 처리한 신청은 null */
  dueAt: string | null;
  processedAt: string | null;
  processorEmail: string | null;
  rejectReasonType: string | null;
  rejectReasonDetail: string | null;
  /** 「기타」로 반려하며 신청자에게 보낸 사유(AF-24) */
  applicantNotice: string | null;
  /**
   * 반려 통지 메일(백엔드 58 5-24) — true 발송 성공 · false 발송 실패(재발송하지 않는다 · 신청자에게 따로 연락) ·
   * null 기록 없음(이 기능 이전 반려 · 업무 이메일 없음 · 발송 중)
   */
  noticeSent: boolean | null;
  /** 반려 정보 파기 예정(반려 + 14일). 반려 전이거나 옛 반려면 null */
  personalDataPurgeDueAt: string | null;
  /** 반려 정보 파기 시각 */
  personalDataPurgedAt: string | null;

  // 본인 인증
  name: string | null;
  birthday: string | null;
  phoneNumber: string | null;
  /**
   * 이전 반려 이력 — 같은 연락처로 반려된 다른 신청, 최근 반려 순. 없으면 빈 배열.
   * 참고용이다(신청을 막지 않는다). 반려 + 1년이 지난 반려는 해시가 지워져 나오지 않는다.
   */
  previousRejections?: Array<PreviousRejection> | null;
  /** 제안 링크로 신청했으면 그 브랜드들, 직접 신청이면 빈 배열 */
  invitingBrands?: Array<{ marketId: number; brandName: string | null }>;
  verificationMethod: string | null;
  verificationMethodLabel: string | null;
  /** 소비자 계정의 마지막 본인인증 시각. 인증 없이 가입했거나 파기 뒤면 null */
  identityVerifiedAt: string | null;

  // 활동 채널
  snsType: SnsType;
  channelUrl: string;
  accountId: string;
  followerCount: number | null;
  businessEmail: string | null;

  // 약관 동의 — 필수 약관 3종은 노출하지 않고 마케팅 동의만 본다(§9-2)
  marketingAgree: boolean | null;

  processingHistory: Array<CreatorProcessingHistoryItem> | null;
}

/**
 * 반려 통지 미리보기 — `GET /admin/creator/applications/{id}/reject-preview`
 * (`CreatorRejectionNoticeResponse`). 실제 발송 메일과 같은 템플릿으로 만든다.
 * `rejectedOn`은 KST 날짜(`LocalDate`, `YYYY-MM-DD`)라 시각 보정을 하지 않는다.
 */
export interface CreatorRejectionNoticePreview {
  reasonType: CreatorRejectionReasonType;
  /** 운영자 화면 라벨 */
  internalLabel: string;
  /** 신청자에게 가는 사유 라벨 */
  noticeLabel: string;
  rejectedOn: string;
  subject: string;
  /** 줄바꿈(\n) 단락 — 상세 사유는 담기지 않는다 */
  body: string;
}

export interface CreatorApplicationRejectData {
  rejectReasonType: CreatorRejectionReasonType;
  /** 신청자에게 보낼 사유(100자) — 「기타」면 필수. 다른 사유에 보내면 400 */
  applicantNotice?: string;
  rejectReasonDetail?: string;
}

export const creatorService = {
  getCreatorApplicationList: async (params: CreatorApplicationParams) => {
    const { data: response } =
      await apiInstance.get<CreatorApplicationListResponse>(
        "/admin/creator/applications",
        { params }
      );

    return response;
  },
  getCreatorApplicationDetail: async (applicationId: number) => {
    const { data: response } =
      await apiInstance.get<CreatorApplicationDetailInfo>(
        `/admin/creator/applications/${applicationId}`
      );

    return response;
  },
  /** 승인은 사유 입력이 없다 — 바디 없이 호출한다(§9-3) */
  approveCreatorApplication: async (applicationId: number) => {
    await apiInstance.post(
      `/admin/creator/applications/${applicationId}/approve`,
      undefined,
      // 실패 알림은 심사 화면이 한 번만 띄운다(이미 처리된 신청이면 문구가 다르다)
      { suppressErrorToast: true }
    );
  },
  rejectCreatorApplication: async (
    applicationId: number,
    data: CreatorApplicationRejectData
  ) => {
    await apiInstance.post(
      `/admin/creator/applications/${applicationId}/reject`,
      data,
      { suppressErrorToast: true }
    );
  },
  /** 반려 통지 미리보기(기-36 C1) — 개발 서버에 배포돼 실호출만 한다(58 반영 · 화면 계산 대체 분기 삭제) */
  getRejectionNoticePreview: async (
    applicationId: number,
    reasonType: CreatorRejectionReasonType
  ): Promise<CreatorRejectionNoticePreview> => {
    const { data } = await apiInstance.get<CreatorRejectionNoticePreview>(
      `/admin/creator/applications/${applicationId}/reject-preview`,
      { params: { reasonType } }
    );
    return data;
  },
};
