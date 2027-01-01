import { apiInstance } from "@/common/lib/apiInstance";
import type { BaseParams, PageInfo } from "@/common/types";

/**
 * 진열 상태 — 백엔드 ProductDisplayStatus와 1:1.
 * "미진열"과 "미진열(요청)"은 **같은 상태값이 아니다** — 백엔드가 HIDDEN/HIDE_REQUEST로
 * 값 자체를 나눠서 내려준다(기능요구사항 §11-2는 "같은 상태값"이라 기술하지만,
 * 실제 API는 별개 enum 값이므로 여기서는 API를 따른다).
 */
export type ProductDisplayStatus =
  "DISPLAY" | "HIDDEN" | "PENDING_REVIEW" | "HIDE_REQUEST";

/** 공구 상태 — 백엔드 ProductGroupBuyStatus와 1:1 */
export type ProductGroupBuyStatus =
  "PREPARING" | "READY" | "IN_PROGRESS" | "NOT_CONNECTED";

/** 미진열 사유 — 백엔드 ProductHideReasonType과 1:1 */
export type ProductHideReasonType =
  "PRODUCT_NOTICE_ERROR" | "AD_DISPLAY_VIOLATION" | "BRAND_REQUEST" | "OTHER";

/** 정렬 — 백엔드 ProductListSortType과 1:1 */
export type ProductListSortType =
  | "REVIEW_FIRST"
  | "CREATED_AT"
  | "MODIFIED_AT"
  | "STOCK_ASC";

/**
 * 목록 탭(시안 04 rev.11) — 「미진열」은 운영팀이 내린 것(HIDDEN)과 브랜드가 내려 달라고 한 것(HIDE_REQUEST)을 함께 본다.
 */
export type ProductListTab = "" | "PENDING_REVIEW" | "HIDDEN" | "DISPLAY";

export interface AdminProductParams extends BaseParams {
  displayStatus: ProductListTab;
  groupBuyStatus: ProductGroupBuyStatus | "";
  /** 상품명 · 상품번호 · 브랜드명 부분 일치 · 브랜드상품코드 */
  keyword: string;
  sortType: ProductListSortType;
}

/** 진열 상태별 건수 — 검색어·공구상태는 반영, 진열상태 필터는 미반영 */
export interface DisplayStatusCounts {
  all: number;
  display: number;
  hidden: number;
  pendingReview: number;
  hideRequest: number;
}

/** 공구 상태별 건수 — 검색어·진열상태는 반영, 공구상태 필터는 미반영 */
export interface GroupBuyStatusCounts {
  all: number;
  preparing: number;
  ready: number;
  inProgress: number;
  notConnected: number;
}

/** 목록 행 — 백엔드 AdminProductDto.ProductListItem과 1:1 */
export interface AdminProductListItem {
  productId: number;
  productNumber: string;
  sellerProductCode: string | null;
  /** 마켓(브랜드)명 */
  marketName: string;
  thumbnailUrl: string | null;
  name: string;
  regularPrice: number;
  createdAt: string;
  modifiedAt: string | null;
  displayStatus: ProductDisplayStatus;
  groupBuyStatus: ProductGroupBuyStatus;
  /** 옵션 재고 합계. 0이면 품절 배지 */
  stock: number | null;
  /** 브랜드가 삭제한 시각(12-22) — 값이 있으면 「삭제됨」이고 진열 상태를 바꿀 수 없다 */
  deletedAt: string | null;
  /** 재검토 기한 — 재검토 대기만 */
  reviewDueAt: string | null;
}

export interface AdminProductListResponse {
  content: Array<AdminProductListItem>;
  pageInfo: PageInfo;
  displayStatusCounts: DisplayStatusCounts;
  groupBuyStatusCounts: GroupBuyStatusCounts;
}

/** 미진열한 때와 지금이 달라진 칸 하나 — 칸에 따라 before · after, rows, images 중 필요한 것만 온다 */
export interface ProductChange {
  /** NAME · OPTIONS · DESCRIPTION(값이 HTML) … */
  field: string;
  label: string;
  before: string | null;
  after: string | null;
  /** 옵션 · 고시의 달라진 줄. 없던 줄은 before, 지운 줄은 after가 null */
  rows: Array<{ label: string; before: string | null; after: string | null }>;
  images: Array<{ type: "REMOVED" | "ADDED"; url: string }>;
}

export type ProductProcessingHistoryType =
  | "PRODUCT_CREATED"
  | "PRODUCT_INFO_UPDATED"
  | "STOCK_UPDATED"
  | "HIDDEN"
  /** 재검토 뒤 미진열 유지 */
  | "HIDE_KEPT"
  | "REDISPLAYED"
  | "HIDE_REQUESTED"
  | "PENDING_REVIEW"
  /** 브랜드가 상품 삭제(12-22) */
  | "PRODUCT_DELETED";

/** 처리 이력의 미진열 사유(사유 + 상세 묶음) */
export interface HideReason {
  reasonType: ProductHideReasonType;
  reasonDescription: string;
  detail: string | null;
}

/**
 * 처리 이력 항목 — 백엔드 ProductProcessingHistoryDto.HistoryItem과 1:1.
 * `title`은 서버가 historyType.description으로 채워 내려주므로 프론트에서 라벨을 만들지 않는다.
 */
export interface ProductHistoryItem {
  historyId: number;
  historyType: ProductProcessingHistoryType;
  title: string;
  previousDisplayStatus: ProductDisplayStatus | null;
  newDisplayStatus: ProductDisplayStatus | null;
  hideReason: HideReason | null;
  stockQuantity: number | null;
  /** 미진열 처리는 운영자 이메일, 그 외 어드민 처리는 "이름 운영자" */
  processorName: string | null;
  createdAt: string;
}

/** 최근 미진열 정보 — 미진열 · 미진열(요청) · 재검토 대기일 때 내려온다 */
export interface LatestHideInfo {
  hideReasonType: ProductHideReasonType;
  hideReasonDescription: string;
  hideDetail: string | null;
  hiddenAt: string;
  processorName: string | null;
}

export interface ProductOptionInfo {
  optionId: number;
  name: string;
  /** 추가 가격 */
  price: number;
}

export interface ProductOptionGroupInfo {
  optionGroupId: number;
  name: string;
  options: Array<ProductOptionInfo>;
}

/** 옵션 조합(SKU) */
export interface ProductVariantInfo {
  variantId: number;
  /**
   * 조합명 — 서버가 옵션명을 `" / "`로 이어 붙인 문자열.
   * 옵션 미사용 상품의 단일 조합은 **null**이다(서버가 name 자리에 null을 넣는다).
   */
  name: string | null;
  /** 옵션가가 포함된 판매가 */
  regularPrice: number;
  stock: number;
  isRepresentative: boolean;
  optionIds: Array<number>;
}

/**
 * 상품정보제공고시 한 줄 — 백엔드 `ProductNoticeDto.Item`과 1:1(12-22 고시 양식 22종).
 * 적은 칸만 이름까지 붙어 양식 순서대로 온다 — 칸 이름을 화면에 박아 두지 않는다.
 */
export interface ProductNoticeItem {
  key: string;
  label: string;
  value: string;
}

/**
 * 상세 — 백엔드 seller ProductDto.ProductDetailResponse와 1:1.
 * 어드민 상세는 셀러와 **같은 DTO**를 재사용한다(AdminProductController.getProductById).
 */
export interface AdminProductDetail {
  productId: number;
  productNumber: string;
  marketId: number;
  marketName: string;
  categoryId: number;
  categoryName: string;
  /** 대 › 중 › 소 */
  categoryPath: Array<string>;
  /** 옛 카테고리인가 — 새 소분류로 옮겨야 한다 */
  categoryLegacy: boolean;
  name: string;
  sellerProductCode: string | null;
  representativeImageUrl: string | null;
  coverImageUrls: Array<string> | null;
  regularPrice: number;
  displayStatus: ProductDisplayStatus;
  groupBuyStatus: ProductGroupBuyStatus;
  latestHideInfo: LatestHideInfo | null;
  isRecommended: boolean;
  /** 고시 양식 이름 — 「화장품」 · 「의류」 … */
  noticeTypeLabel: string;
  /** 소분류 기본과 다른 양식을 브랜드가 직접 골랐는가 */
  noticeTypeOverridden: boolean;
  productNoticeItems: Array<ProductNoticeItem>;
  /** 「개봉하거나 사용하면 단순 변심 반품이 안 돼요」 체크 때 상품 상세에 붙는 문구 — 꺼져 있으면 null */
  withdrawalRestrictionNotice: string | null;
  /** HTML */
  description: string | null;
  createdAt: string;
  /** 브랜드가 삭제한 시각 — 삭제 전이면 null */
  deletedAt: string | null;
  optionGroups: Array<ProductOptionGroupInfo> | null;
  variants: Array<ProductVariantInfo> | null;
  processingHistory: Array<ProductHistoryItem> | null;
  /** 재검토 기한 — 재검토 대기만 */
  reviewDueAt: string | null;
  /** 브랜드가 고친 내용 — 미진열할 때 저장해 둔 정보가 없으면 null */
  changes: Array<ProductChange> | null;
}

/** 진열 상태 변경 요청 — HIDDEN일 때 hideReasonType 필수 */
export interface UpdateDisplayStatusData {
  displayStatus: Extract<ProductDisplayStatus, "DISPLAY" | "HIDDEN">;
  hideReasonType?: ProductHideReasonType;
  hideDetail?: string;
}

export interface KeepHiddenData {
  hideReasonType: Exclude<ProductHideReasonType, "BRAND_REQUEST">;
  hideDetail: string;
}

/** 서버 조회 조건 — 진열 상태는 한 번에 하나만 받는다 */
interface ServerListParams extends Omit<
  AdminProductParams,
  "displayStatus" | "groupBuyStatus"
> {
  displayStatus?: ProductDisplayStatus;
  groupBuyStatus?: ProductGroupBuyStatus;
}

async function fetchList(params: ServerListParams) {
  const { data } = await apiInstance.get<AdminProductListResponse>(
    "/admin/products",
    { params, suppressErrorToast: true }
  );
  return data;
}

/** 서버 정렬과 같은 순서 — 같은 값이면 나중에 등록한 상품이 먼저다 */
function compareBy(sortType: ProductListSortType) {
  return (a: AdminProductListItem, b: AdminProductListItem) => {
    let order = 0;
    if (sortType === "STOCK_ASC") order = (a.stock ?? 0) - (b.stock ?? 0);
    else if (sortType === "MODIFIED_AT")
      order = (b.modifiedAt ?? "").localeCompare(a.modifiedAt ?? "");
    else order = b.createdAt.localeCompare(a.createdAt);
    return order || b.productId - a.productId;
  };
}

/**
 * 「미진열」 탭 — 서버가 진열 상태를 하나씩만 받아 두 번 부른 뒤 합친다.
 * 각 목록의 앞 page × size건 안에 합친 목록의 그 쪽이 반드시 들어 있다.
 */
async function fetchHiddenList(params: ServerListParams) {
  const { page, size, sortType } = params;
  const top = { ...params, page: 1, size: page * size };
  const [hidden, requested] = await Promise.all([
    fetchList({ ...top, displayStatus: "HIDDEN" }),
    fetchList({ ...top, displayStatus: "HIDE_REQUEST" }),
  ]);
  const totalResults =
    hidden.pageInfo.totalResults + requested.pageInfo.totalResults;
  const totalPages = Math.ceil(totalResults / size);

  return {
    ...hidden,
    content: [...hidden.content, ...requested.content]
      .sort(compareBy(sortType))
      .slice((page - 1) * size, page * size),
    pageInfo: {
      currentPage: page,
      totalPages,
      totalResults,
      limit: size,
      hasNext: page < totalPages,
    },
  };
}

export const productService = {
  getProductList: (params: AdminProductParams) => {
    const { displayStatus, groupBuyStatus, ...rest } = params;
    const serverParams: ServerListParams = {
      ...rest,
      groupBuyStatus: groupBuyStatus || undefined,
    };
    return displayStatus === "HIDDEN"
      ? fetchHiddenList(serverParams)
      : fetchList({
          ...serverParams,
          displayStatus: displayStatus || undefined,
        });
  },
  getProductDetail: async (productId: number) => {
    const { data } = await apiInstance.get<AdminProductDetail>(
      `/admin/products/${productId}`
    );
    return data;
  },
  /** 미진열 처리(HIDDEN) / 다시 진열(DISPLAY) — 삭제된 상품이면 409 PRODUCT_ALREADY_DELETED */
  updateDisplayStatus: async (
    productId: number,
    data: UpdateDisplayStatusData
  ) => {
    const { data: response } = await apiInstance.patch(
      `/admin/products/${productId}/display-status`,
      data
    );

    return response;
  },
  /** 재검토 대기 → 미진열 유지. 브랜드 요청(BRAND_REQUEST)은 사유로 받지 않는다 */
  keepHidden: async (productId: number, data: KeepHiddenData) => {
    await apiInstance.post(`/admin/products/${productId}/keep-hidden`, data);
  },
};
