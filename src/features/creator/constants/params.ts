import type {
  CreatorRejectionReasonType,
  SnsType,
} from "@/features/creator/services/creatorService";

export const CREATOR_APPLICATION_STATUS = {
  PENDING: "심사 대기",
  APPROVED: "승인",
  REJECTED: "반려",
} as const;

/**
 * 반려 사유 유형 — 백엔드 CreatorRejectionReasonType 4종 전부 노출.
 * 브랜드(서류 중심)와 값이 하나도 겹치지 않는다(기능요구사항 §9-4).
 *
 * 「허위」라는 단정을 신청자에게 보내지 않으려고 허위 팔로워 의심만 통지 라벨이 다르다.
 * 실제로 나가는 문장은 서버 미리보기 API가 준다.
 */
export const CREATOR_REJECTION_REASONS: Array<{
  value: CreatorRejectionReasonType;
  label: string;
}> = [
  {
    value: "CHANNEL_PERFORMANCE_UNVERIFIABLE",
    label: "채널 실적 확인 불가",
  },
  {
    value: "IDENTITY_INFO_MISMATCH",
    label: "본인 인증 정보 불일치",
  },
  {
    value: "SUSPECTED_FAKE_FOLLOWERS",
    label: "허위 팔로워 의심 (통지: 채널 운영 기준 미충족)",
  },
  // 직접 입력한 상세 사유는 신청자에게 가지 않으므로 「기타(직접 입력)」가 아니다
  { value: "OTHER", label: "기타" },
];

/** 활동 플랫폼 표시 라벨 — 서버 `SnsType` 4종 */
export const SNS_TYPE_LABELS: Record<SnsType, string> = {
  INSTAGRAM: "인스타그램",
  TIKTOK: "TikTok",
  X: "X",
  YOUTUBE: "YouTube",
};

/** 상세 화면에서 반려 사유 코드를 한글로 표시하기 위한 맵(내부 라벨) */
export const CREATOR_REJECTION_REASON_LABELS: Record<string, string> = {
  CHANNEL_PERFORMANCE_UNVERIFIABLE: "채널 실적 확인 불가",
  IDENTITY_INFO_MISMATCH: "본인 인증 정보 불일치",
  SUSPECTED_FAKE_FOLLOWERS: "허위 팔로워 의심",
  OTHER: "기타",
};
