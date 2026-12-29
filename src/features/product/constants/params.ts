import type { PanelSelectOption } from "@/common/components/Panel/PanelToolbar";
import { SELECTED_PARAM } from "@/common/hooks/useListUrlState";
import type {
  AdminProductParams,
  ProductDisplayStatus,
  ProductGroupBuyStatus,
  ProductHideReasonType,
  ProductListSortType,
} from "@/features/product/services/productService";

export const PRODUCT_DISPLAY_STATUS: Record<ProductDisplayStatus, string> = {
  DISPLAY: "진열",
  HIDDEN: "미진열",
  PENDING_REVIEW: "재검토 대기",
  HIDE_REQUEST: "미진열(요청)",
};

export const PRODUCT_GROUP_BUY_STATUS: Record<ProductGroupBuyStatus, string> = {
  PREPARING: "준비 중",
  READY: "준비 완료",
  IN_PROGRESS: "판매 중",
  NOT_CONNECTED: "연결 없음",
};

/**
 * 미진열 사유 4종 — 백엔드 ProductHideReasonType 그대로.
 * 어드민 상품의 미진열 사유는 브랜드에게 **공개**된다(§11-11) —
 * 인플루언서 입점 신청의 반려 사유(비공개)와 정반대이므로 문구를 섞어 쓰면 안 된다.
 */
export const PRODUCT_HIDE_REASONS: Array<{
  value: ProductHideReasonType;
  label: string;
}> = [
  { value: "PRODUCT_NOTICE_ERROR", label: "상품 정보 제공 고시 오류" },
  { value: "AD_DISPLAY_VIOLATION", label: "표시·광고 위반 의심" },
  { value: "BRAND_REQUEST", label: "브랜드 요청" },
  { value: "OTHER", label: "기타(직접 입력)" },
];

/** 재검토 대기 → 미진열 유지에서 사유 · 상세 사유 글자 수 */
export const HIDE_DETAIL_MAX_LENGTH = 500;

export const PRODUCT_LIST_DEFAULTS: AdminProductParams = {
  displayStatus: "",
  groupBuyStatus: "",
  sortType: "CREATED_AT",
  keyword: "",
  page: 1,
  size: 20,
};

export const PRODUCT_GROUP_BUY_OPTIONS: Array<
  PanelSelectOption<ProductGroupBuyStatus | "">
> = [
  { value: "", label: "공구 전체" },
  { value: "IN_PROGRESS", label: "공구 판매 중" },
  { value: "READY", label: "공구 준비 완료" },
  { value: "PREPARING", label: "공구 준비 중" },
  { value: "NOT_CONNECTED", label: "공구 연결 없음" },
];

/** 시안의 기본값 「처리할 일 먼저」는 서버 정렬이 생기면(AF-56) 맨 앞에 넣고 기본값으로 바꾼다 */
export const PRODUCT_SORT_OPTIONS: Array<
  PanelSelectOption<ProductListSortType>
> = [
  { value: "STOCK_ASC", label: "재고 적은 순" },
  { value: "MODIFIED_AT", label: "최근 수정 순" },
  { value: "CREATED_AT", label: "최근 등록 순" },
];

export const PRODUCT_LIST_PATH = "/product/list";
export const CATEGORY_NOTICE_PATH = "/product/list/categories";

/** 다른 화면에서 상품을 열 때 — 목록이 열리고 그 상품이 골라져 있다 */
export const productPath = (productId: number) =>
  `${PRODUCT_LIST_PATH}?${SELECTED_PARAM}=${productId}`;
