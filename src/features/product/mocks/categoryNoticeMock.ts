/*
  소분류의 기본 고시 양식 · 양식의 칸 목록은 서버가 브랜드에게만 내린다(`/v1/seller/category` · `/v1/seller/products/notice-forms`).
  어드민이 쓰는 `/v1/common/categories`에는 양식이 없어, 개발 서버에서만 시안 G1의 예시를 보여 준다.
*/
import { DEV_MOCK_ENABLED } from "@/common/utils/devMock";

export interface NoticeForm {
  label: string;
  fields: Array<{ label: string; isRequired: boolean }>;
}

export interface CategoryNoticeInfo {
  /** 기본 고시 양식 */
  form: NoticeForm;
  /** 브랜드가 바꿀 수 있는 양식 */
  alternativeLabel: string | null;
}

const PROCESSED_FOOD: NoticeForm = {
  label: "가공식품",
  fields: [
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
};

/** 배포본은 null — 화면이 양식 열을 빼고 「준비 중」으로 적는다 */
export const getCategoryNotice: ((name: string) => CategoryNoticeInfo) | null =
  DEV_MOCK_ENABLED
    ? (name) => ({
        form: PROCESSED_FOOD,
        alternativeLabel: ["닭가슴살", "샐러드"].includes(name)
          ? "농수축산물"
          : null,
      })
    : null;
