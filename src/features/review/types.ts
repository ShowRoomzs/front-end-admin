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
