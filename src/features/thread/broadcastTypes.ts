import type { AttachmentStatus, AttachmentType } from "@/features/thread/types";

/*
  전체 메시지(AJ-52) · 자주 쓰는 답변(AJ-53) — 백엔드 `AdminBroadcastDto`와 1:1.
*/

export type RecipientKind = "BRAND" | "INFLUENCER";

/** 받는 사람 후보 — 승인 전 · 탈퇴한 회원은 없다. 이름순 */
export interface BroadcastCandidate {
  /** 그 회원의 운영팀 채널 — 보낼 때 이 값을 넣는다 */
  threadId: number;
  name: string;
  /** 지금 판매 중인 공구가 있는가 */
  selling: boolean;
}

export interface BroadcastCandidates {
  brands: Array<BroadcastCandidate>;
  influencers: Array<BroadcastCandidate>;
}

export interface BroadcastSendRequest {
  /** 같은 값으로 다시 보내면 처음 보낸 것을 그대로 돌려준다 */
  clientKey: string;
  title: string;
  content: string;
  threadIds: Array<number>;
  attachmentIds: Array<number>;
}

export interface BroadcastItem {
  broadcastId: number;
  title: string;
  sentAt: string;
  operatorName: string | null;
  brandCount: number;
  influencerCount: number;
  readCount: number;
  /** 보내는 중인 곳도 센다 */
  unreadCount: number;
}

export interface BroadcastRecipient {
  threadId: number;
  tab: RecipientKind;
  name: string;
  /** 브랜드 담당자 · 인플루언서 이름 */
  personName: string | null;
  phoneNumber: string | null;
}

export interface BroadcastAttachment {
  attachmentId: number;
  status: AttachmentStatus;
  type: AttachmentType;
  originalName: string;
  extension: string;
  sizeBytes: number;
}

export interface BroadcastDetail {
  summary: BroadcastItem;
  content: string;
  attachments: Array<BroadcastAttachment>;
  unread: Array<BroadcastRecipient>;
  read: Array<BroadcastRecipient>;
}

export interface QuickReply {
  quickReplyId: number;
  name: string;
  content: string;
  updatedByName: string | null;
  updatedAt: string;
}

export interface QuickReplyRequest {
  name: string;
  content: string;
}
