/**
 * 상태 둘 — **지우기는 없다.** 내린 공지도 그때 무엇을 알렸는지 기록으로 남는다.
 * 임시 저장도 없다. 등록하면 바로 보인다.
 */
export type NoticeStatus = "PUBLISHED" | "ENDED";

export interface NoticeListItem {
  noticeId: number;
  title: string;
  pinned: boolean;
  status: NoticeStatus;
  createdAt: string;
  modifiedAt: string;
}

export interface NoticeDetail extends NoticeListItem {
  /** 편집기 HTML. 옛 공지는 태그 없는 글일 수 있다 */
  content: string;
  /** 게시 종료일 때만 */
  endedAt: string | null;
  authorName: string;
}

/** 상태는 저장으로 바뀌지 않는다 — [게시 종료] [다시 게시]로만 바뀐다 */
export interface NoticeFormRequest {
  title: string;
  content: string;
  pinned: boolean;
}
