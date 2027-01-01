/*
  양식의 칸 목록은 서버가 브랜드에게만 내린다(`/v1/seller/products/notice-forms`).
  개발 서버에서만 시안 G1의 예시를 보여 준다.
*/
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";
import type { NoticeType } from "@/features/category/constants/notice";

interface NoticeField {
  label: string;
  isRequired: boolean;
}

/** 배포본은 비어 있다 — 화면이 「준비 중」으로 적는다 */
export const NOTICE_FIELDS: Partial<Record<NoticeType, Array<NoticeField>>> =
  DEV_MOCK_ENABLED
    ? {
        PROCESSED_FOOD: [
          { label: "제품명", isRequired: true },
          { label: "식품의 유형", isRequired: true },
          { label: "생산자 · 소재지", isRequired: true },
          { label: "제조연월일 · 소비기한", isRequired: true },
          { label: "내용량 · 수량", isRequired: true },
          { label: "원재료명 · 함량", isRequired: true },
          { label: "영양성분", isRequired: false },
          { label: "유전자변형식품 여부", isRequired: false },
          { label: "소비자 안전 주의사항", isRequired: true },
          { label: "수입식품 문구", isRequired: false },
          { label: "소비자상담 전화번호", isRequired: true },
        ],
      }
    : {};
