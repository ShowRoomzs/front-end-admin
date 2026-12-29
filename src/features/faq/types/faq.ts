export interface FaqCategory {
  key: string;
  description: string;
}

/** 서버 분류 목록 맨 앞의 거르기 전용 값 — 저장할 수 없다 */
export const FAQ_CATEGORY_ALL = "ALL";

export interface Faq {
  id: number;
  category: string;
  categoryDisplayName: string;
  question: string;
  answer: string;
  createdAt: string;
  modifiedAt: string;
  displayOrder: number;
}

export interface FaqRequest {
  category: string;
  question: string;
  answer: string;
}

export interface FaqReorderItem {
  faqId: number;
  displayOrder: number;
}
