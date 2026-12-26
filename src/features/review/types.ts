import type { PageInfo } from "@/common/types";

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELED";

/** 왼쪽 목록 탭 — 대기 · 승인 · 반려 · 전체 */
export type ReviewTab = "PENDING" | "APPROVED" | "REJECTED" | "ALL";

export interface ReviewCounts {
  pending: number;
  approved: number;
  rejected: number;
  all: number;
}

/** 세 심사 목록 응답이 공통으로 갖는 모양 */
export interface ReviewListPage<T> {
  content: Array<T>;
  pageInfo: PageInfo;
  statusCounts: ReviewCounts;
}

/** 오른쪽에서 크게 볼 서류 한 장 */
export interface ReviewDocument {
  key: string;
  /** 서류 이름 — 「사업자등록증」 */
  label: string;
  url: string;
  /** 서버가 확장자를 따로 주면 넣는다(없으면 주소에서 읽는다) */
  extension?: string;
}

/**
 * 이전 반려 1건 — 백엔드 `PreviousRejection`.
 * 같은 연락처(인플루언서) · 사업자등록번호(브랜드) 해시로 찾은 다른 신청의 반려다.
 * 해시는 반려 + 1년에 지워져 그보다 오래된 반려는 오지 않는다.
 */
export interface PreviousRejection {
  applicationId: number;
  /** 반려 시각(UTC) */
  rejectedAt: string | null;
  reasonType: string | null;
  /** 운영자용 사유 라벨 */
  reasonLabel: string | null;
  reasonDetail: string | null;
}
