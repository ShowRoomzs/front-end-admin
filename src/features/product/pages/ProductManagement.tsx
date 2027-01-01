import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import {
  PanelEmpty,
  PanelPager,
  PanelTable,
} from "@/common/components/Panel/PanelTable";
import {
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { LINK_CLASS, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { objectParticle, withParticle } from "@/common/utils/particle";
import {
  HideModal,
  KeepHiddenModal,
} from "@/features/product/components/HideModals";
import ProductSummary from "@/features/product/components/ProductSummary";
import { productColumns } from "@/features/product/constants/columns";
import {
  CATEGORY_NOTICE_PATH,
  PRODUCT_GROUP_BUY_OPTIONS,
  PRODUCT_LIST_DEFAULTS,
  PRODUCT_SORT_OPTIONS,
} from "@/features/product/constants/params";
import { useGetProductDetail } from "@/features/product/hooks/useGetProductDetail";
import { useGetProductList } from "@/features/product/hooks/useGetProductList";
import { useUpdateDisplayStatus } from "@/features/product/hooks/useUpdateDisplayStatus";
import {
  productService,
  type AdminProductDetail,
  type AdminProductListItem,
  type KeepHiddenData,
  type UpdateDisplayStatusData,
} from "@/features/product/services/productService";
import { latestHide } from "@/features/product/utils/latestHide";
import { useEffect, useMemo, useState } from "react";
import toast from "@/common/lib/toast";
import { Link, useLocation } from "react-router-dom";

/** 브랜드 요청으로 내린 상품은 서버가 그 사유를 받지 않는다 */
function keptReason(detail: AdminProductDetail) {
  const type = latestHide(detail)?.reasonType;
  return !type || type === "BRAND_REQUEST" ? "OTHER" : type;
}

const NO_ROWS: Array<AdminProductListItem> = [];

/**
 * 상품 관리(시안 04 rev.11) — 왼쪽 목록 + 오른쪽 요약. 상세 화면을 따로 두지 않는다.
 * 재검토 대기 상품을 처리하면 다음 재검토 대기 상품을 바로 연다.
 */
export default function ProductManagement() {
  const { search } = useLocation();
  const { params, selectedParam, setParams, select } = useListUrlState(
    PRODUCT_LIST_DEFAULTS
  );
  const { displayStatus, groupBuyStatus, sortType, keyword, page, size } =
    params;

  const list = useGetProductList(params);
  const rows = list.data?.content ?? NO_ROWS;
  const totalPages = list.data?.pageInfo.totalPages ?? 1;
  const counts = list.data?.displayStatusCounts;

  // 고른 줄이 주소에 없으면 첫 줄 — 다른 화면에서 온 상품은 이 쪽에 없어도 오른쪽에 연다
  const selectedId = selectedParam ?? rows[0]?.productId ?? null;
  const product = useGetProductDetail(selectedId);
  const detail = product.data;

  const update = useUpdateDisplayStatus();
  const [modal, setModal] = useState<"hide" | "keep" | null>(null);

  // 처리하고 나서 마지막 쪽이 비면 남은 마지막 쪽으로 옮긴다
  const isPastEnd =
    !list.isPlaceholderData && list.isSuccess && page > Math.max(1, totalPages);
  useEffect(() => {
    if (isPastEnd) setParams({ page: Math.max(1, totalPages) });
  }, [isPastEnd, setParams, totalPages]);

  // 보일 상품이 없으면 거르고 줄 세울 것도 없다(시안 A7 · A8 · E1). 공구 상태로 걸러서 빈 때는 되돌릴 수 있게 둔다
  const hasFilters = rows.length > 0 || list.isPending || groupBuyStatus !== "";

  const columns = useMemo(() => productColumns(sortType), [sortType]);

  /** 재검토 대기를 처리한 뒤 — 이 쪽에 남은 것을 먼저, 없으면 전체에서 찾는다 */
  const openNextReview = async (doneId: number) => {
    const inPage = rows.find(
      (row) =>
        row.productId !== doneId && row.displayStatus === "PENDING_REVIEW"
    );
    if (inPage) {
      select(inPage.productId);
      return;
    }
    const pending = await productService
      .getProductList({
        ...PRODUCT_LIST_DEFAULTS,
        displayStatus: "PENDING_REVIEW",
        sortType,
      })
      .catch(() => null);
    const next = pending?.content.find((row) => row.productId !== doneId);
    if (next) {
      setParams(
        { displayStatus: "PENDING_REVIEW", groupBuyStatus: "", keyword: "" },
        next.productId
      );
    } else {
      // 남은 것이 없으면 그 상품을 그대로 보여 준다
      select(doneId);
    }
  };

  const changeStatus = (
    target: AdminProductDetail,
    data: UpdateDisplayStatusData | KeepHiddenData,
    message: string
  ) => {
    update.mutate(
      { productId: target.productId, data },
      {
        onSuccess: () => {
          toast.success(
            `${target.name}${objectParticle(target.name)} ${message}`
          );
          if (target.displayStatus === "PENDING_REVIEW") {
            openNextReview(target.productId);
          } else {
            // 탭 조건에서 벗어난 상품은 목록에서 빠지므로 첫 줄로, 전체에서는 그대로 둔다
            select(displayStatus ? null : target.productId);
          }
        },
        // 실패 이유는 공용 알림이 띄운다
        onSettled: () => setModal(null),
      }
    );
  };

  let placeholder = <PanelEmpty>불러오는 중…</PanelEmpty>;
  if (list.isError) {
    placeholder = (
      <PanelEmpty
        title="목록을 불러오지 못했습니다"
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => list.refetch()}
          >
            다시 불러오기
          </button>
        }
      >
        잠시 뒤 다시 시도해 주세요
      </PanelEmpty>
    );
  } else if (list.isSuccess && keyword) {
    placeholder = (
      <PanelEmpty
        title={`「${keyword}」${withParticle(keyword)} 맞는 상품이 없습니다`}
        action={
          <button
            type="button"
            className={PANEL_BTN}
            onClick={() => setParams({ keyword: "" })}
          >
            검색 지우기
          </button>
        }
      >
        상품명, 브랜드명, 상품번호, 브랜드상품코드로 찾습니다
      </PanelEmpty>
    );
  } else if (list.isSuccess && displayStatus === "PENDING_REVIEW") {
    placeholder = (
      <PanelEmpty title="재검토할 상품이 없습니다">
        브랜드가 미진열된 상품을 고치면 여기에 나옵니다
      </PanelEmpty>
    );
  } else if (list.isSuccess) {
    placeholder = <PanelEmpty title="상품이 없습니다" />;
  }

  return (
    <>
      <PageTitleBar
        title="상품 관리"
        aside={
          <Link
            to={CATEGORY_NOTICE_PATH}
            state={{ listSearch: search }}
            className={`${LINK_CLASS} text-[13px]`}
          >
            카테고리 · 고시 양식 보기
          </Link>
        }
      >
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="상품 검색"
          placeholder="상품명 · 브랜드명 · 상품번호 · 브랜드상품코드"
          onSearch={(value) => setParams({ keyword: value, displayStatus: "" })}
        />
      </PageTitleBar>

      <SplitPanel layout="side">
        <PanelMain>
          <PanelToolbar
            value={displayStatus}
            onChange={(value) => setParams({ displayStatus: value })}
            tabs={[
              { value: "", label: "전체", count: counts?.all },
              {
                value: "PENDING_REVIEW",
                label: "재검토 대기",
                count: counts?.pendingReview,
              },
              {
                value: "HIDDEN",
                label: "미진열",
                count: counts && counts.hidden + counts.hideRequest,
              },
              { value: "DISPLAY", label: "진열", count: counts?.display },
            ]}
          >
            {hasFilters && (
              <>
                <PanelSelect
                  ariaLabel="공구 상태"
                  value={groupBuyStatus}
                  options={PRODUCT_GROUP_BUY_OPTIONS}
                  onChange={(value) => setParams({ groupBuyStatus: value })}
                />
                <PanelSelect
                  ariaLabel="정렬"
                  value={sortType}
                  options={PRODUCT_SORT_OPTIONS}
                  onChange={(value) => setParams({ sortType: value })}
                />
                <PanelSizeSelect
                  value={size}
                  onChange={(value) => setParams({ size: value })}
                />
              </>
            )}
          </PanelToolbar>
          <PanelTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.productId}
            selectedKey={selectedId}
            onSelect={select}
            placeholder={placeholder}
            scrollKey={[
              displayStatus,
              groupBuyStatus,
              sortType,
              keyword,
              page,
              size,
            ].join("|")}
          />
          <PanelPager
            page={page}
            totalPages={totalPages}
            onChange={(next) => setParams({ page: next })}
          />
        </PanelMain>

        <ProductSummary
          detail={detail}
          modifiedAt={
            rows.find((row) => row.productId === selectedId)?.modifiedAt
          }
          isLoading={product.isLoading || list.isLoading}
          isError={product.isError}
          onRetry={() => product.refetch()}
          isSubmitting={update.isPending}
          onHide={() => setModal("hide")}
          onKeepHidden={() => setModal("keep")}
          onRelist={() =>
            detail &&
            changeStatus(
              detail,
              { displayStatus: "DISPLAY" },
              "다시 진열했습니다."
            )
          }
        />
      </SplitPanel>

      {detail && modal === "hide" && (
        <HideModal
          productName={detail.name}
          isInGroupBuy={detail.groupBuyStatus === "IN_PROGRESS"}
          isSubmitting={update.isPending}
          onClose={() => setModal(null)}
          onSubmit={(hideReasonType, hideDetail) =>
            changeStatus(
              detail,
              {
                displayStatus: "HIDDEN",
                hideReasonType,
                hideDetail: hideDetail || undefined,
              },
              "미진열했습니다."
            )
          }
        />
      )}
      {detail && modal === "keep" && (
        <KeepHiddenModal
          productName={detail.name}
          isSubmitting={update.isPending}
          onClose={() => setModal(null)}
          onSubmit={(hideDetail) =>
            changeStatus(
              detail,
              {
                // 창에서 사유를 다시 고르지 않는다 — 앞서 고른 사유를 잇는다
                hideReasonType: keptReason(detail),
                hideDetail,
              },
              "미진열로 두었습니다."
            )
          }
        />
      )}
    </>
  );
}
