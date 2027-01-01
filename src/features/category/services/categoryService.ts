import { apiInstance } from "@/common/lib/apiInstance";
import type { NoticeType } from "@/features/category/constants/notice";
import type { Filter } from "@/features/filter/services/filterService";

export interface CategoryFilter {
  filterId: number;
  selectedValueIds: number[];
}
/** 소분류의 고시 양식 */
export interface CategoryNotice {
  type: NoticeType;
  /** 기본 양식 이름 */
  label: string;
  /** 브랜드가 바꿀 수 있는 양식 */
  alternativeType: NoticeType | null;
}
export interface Category {
  categoryId: number | string; // 실제 타입은 number
  name: string;
  order: number;
  iconUrl: string;
  parentId?: number | string; // 실제 타입은 number
  filters?: Array<Filter | CategoryFilter>;
  /** 옛 카테고리인가(12-22) — 상품이 남아 있는 동안만 목록에 나온다. 화면에서 새로 만든 행에는 없다 */
  legacy?: boolean;
  /** 소분류에만 있다 */
  notice?: CategoryNotice | null;
}

/** 카테고리 상품 이동 결과 — 백엔드 `CategoryDto.MoveProductsResponse` */
export interface MoveProductsResponse {
  categoryId: number;
  targetCategoryId: number;
  /** 옮긴 상품 수(삭제한 상품 포함) */
  movedCount: number;
}

export type CategoryResponse = Array<Category>;

export const categoryService = {
  getCategories: async () => {
    const { data: response } =
      await apiInstance.get<CategoryResponse>("/common/categories");

    return response;
  },
  /**
   * 한 카테고리의 상품을 모두 새 소분류로 옮긴다(12-22) — 고시 양식 · 적은 칸은 그대로 · 되돌리기 없음.
   * 목적지가 옛 카테고리 · 하위가 있는 분류 · 같은 카테고리면 400 CATEGORY_NOT_SELECTABLE.
   */
  moveProducts: async (categoryId: number, targetCategoryId: number) => {
    const { data: response } = await apiInstance.post<MoveProductsResponse>(
      `/admin/categories/${categoryId}/move-products`,
      { targetCategoryId }
    );

    return response;
  },
};
