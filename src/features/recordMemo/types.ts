import type { PageResponse } from "@/common/types/page";

/** 메모를 남길 수 있는 거래 기록(`RecordMemoTarget`) — ORDER의 대상은 하위주문이다 */
export type RecordMemoTarget = "ORDER" | "CLAIM" | "REFUND" | "SETTLEMENT";

/** `AdminRecordMemo` — 쌓이기만 하고 고치거나 지울 수 없다 */
export interface RecordMemo {
  memoId: number;
  targetType: RecordMemoTarget;
  targetId: number;
  authorName: string;
  content: string;
  createdAt: string;
  mine: boolean;
}

/** `AdminRecordMemoPage` — 최신순 */
export type RecordMemoPage = PageResponse<RecordMemo>;
