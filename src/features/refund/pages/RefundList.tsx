import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelPager, PanelTable } from "@/common/components/Panel/PanelTable";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import {
  DueSortSelect,
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import {
  FilterChip,
  FilterRow,
  SearchResultBar,
} from "@/features/order/components/shared/FilterParts";
import {
  ListPlaceholder,
  SearchEmpty,
} from "@/features/order/components/shared/ListPlaceholder";
import { useGetOrderBrandOptions } from "@/features/order/hooks/useOrderQueries";
import { REFUND_COLUMNS } from "@/features/refund/components/list/refundColumns";
import {
  REFUND_LIST_DEFAULTS,
  REFUND_PERIODS,
  REFUND_ROUTE_OPTIONS,
  REFUND_SORT_OPTIONS,
  REFUND_TAB_LABEL,
  REFUND_TABS,
  refundDetailPath,
} from "@/features/refund/constants/params";
import {
  useGetConsumerRefunds,
  useGetRefundList,
  useGetRefundSummary,
} from "@/features/refund/hooks/useAdminRefund";
import type { RefundItem, RefundView } from "@/features/refund/types";
import {
  resolveRefundParams,
  toFilterQuery,
  toListQuery,
} from "@/features/refund/utils/params";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const NO_ROWS: Array<RefundItem> = [];
const EMPTY_TITLE: Record<RefundView, string> = {
  TODO: "처리할 일이 없습니다",
  WAITING: "기다리는 환불이 없습니다",
  DONE: "조건에 맞는 환불이 없습니다",
  REJECTED: "조건에 맞는 환불이 없습니다",
  ALL: "조건에 맞는 환불이 없습니다",
};

/** 환불 관리(시안 06c rev.18) — 처리할 일부터 보이고, 줄을 누르면 상세로 간다 */
export default function RefundList() {
  const { params, setParams } = useListUrlState(REFUND_LIST_DEFAULTS);
  const state = resolveRefundParams(params);
  const { tab, keyword, page, size, route, marketId, userId } = state;
  const isSearching = keyword !== "";
  const isConsumer = userId !== "" && !isSearching;
  const isOpen = tab === "TODO" || tab === "WAITING";
  const navigate = useNavigate();
  const { search } = useLocation();

  const list = useGetRefundList(toListQuery(state), !isConsumer);
  const consumerList = useGetConsumerRefunds(isConsumer ? userId : "");
  const { data: summary } = useGetRefundSummary(toFilterQuery(state));
  const { data: brands = [] } = useGetOrderBrandOptions(true);

  const query = isConsumer ? consumerList : list;
  const rows = (isConsumer ? consumerList.data : list.data?.content) ?? NO_ROWS;
  const total = list.data?.pageInfo.totalResults;

  // 환불번호를 끝까지 적었으면 바로 상세를 연다
  const exact =
    isSearching &&
    !list.isPlaceholderData &&
    rows.length === 1 &&
    rows[0].refundNo === keyword.toUpperCase()
      ? rows[0].refundTaskId
      : null;
  useEffect(() => {
    if (exact !== null) navigate(refundDetailPath(exact), { replace: true });
  }, [exact, navigate]);

  const isBlank = query.isError || (query.isSuccess && rows.length === 0);
  const hasCondition = !!route || !!marketId;
  // 빈 목록이라도 조건을 골라 비었으면 조건을 바꿀 수 있어야 한다
  const hasControls =
    !isSearching && !isConsumer && (!isBlank || !isOpen || hasCondition);

  const counts = summary?.viewCounts;
  const tabs = REFUND_TABS.filter(
    // 「기다리는 중」은 있을 때만 나온다
    (value) => value !== "WAITING" || !!counts?.WAITING || tab === "WAITING"
  );

  return (
    <>
      <PageTitleBar title="환불 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="환불 검색"
          placeholder="환불번호 · 주문번호 · 접수번호 · 소비자 · 연락처 뒤 4자리 · PG 거래번호"
          onSearch={(value) => setParams({ keyword: value })}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={tabs.map((value) => ({
              value,
              label: REFUND_TAB_LABEL[value],
              count: counts?.[value],
              isUrgent: value === "TODO" && !!summary?.tabs.FAILED?.count,
            }))}
            // 검색 결과와 한 소비자의 환불은 어느 칸에도 속하지 않는다
            value={isSearching || isConsumer ? ("" as RefundView) : tab}
            onChange={(value) =>
              setParams({ tab: value, keyword: "", userId: "" })
            }
          >
            {hasControls && (
              <>
                {hasCondition && (
                  <button
                    type="button"
                    className={cn(LINK_CLASS, "mr-1 text-[13px]")}
                    onClick={() => setParams({ route: "", marketId: "", tab })}
                  >
                    조건 지우기
                  </button>
                )}
                {!isOpen && (
                  <PanelSelect
                    ariaLabel="처리한 날"
                    value={state.period}
                    options={REFUND_PERIODS}
                    onChange={(period) => setParams({ period, tab })}
                  />
                )}
                <PanelSelect
                  ariaLabel="환불 사유"
                  value={route}
                  options={REFUND_ROUTE_OPTIONS}
                  onChange={(value) => setParams({ route: value, tab })}
                />
                <PanelSelect
                  ariaLabel="브랜드"
                  value={marketId}
                  options={[
                    { value: "", label: "브랜드 전체" },
                    ...brands.map(({ id, name }) => ({
                      value: id,
                      label: name,
                    })),
                  ]}
                  onChange={(value) => setParams({ marketId: value, tab })}
                />
                {isOpen ? (
                  <DueSortSelect />
                ) : (
                  <>
                    <PanelSelect
                      ariaLabel="정렬"
                      value={state.sort}
                      options={REFUND_SORT_OPTIONS}
                      onChange={(sort) => setParams({ sort, tab })}
                    />
                    <PanelSizeSelect
                      value={size}
                      onChange={(value) => setParams({ size: value })}
                    />
                  </>
                )}
              </>
            )}
          </PanelToolbar>

          {isSearching && (rows.length > 0 || list.isPending) && (
            <SearchResultBar
              keyword={keyword}
              total={total}
              note="전체 기간에서 찾았습니다"
              onClear={() => setParams({ keyword: "" })}
            />
          )}
          {isConsumer && (
            <FilterRow>
              <FilterChip
                label="소비자"
                value={rows[0]?.consumerName ?? `#${userId}`}
                onRemove={() => setParams({ userId: "", tab })}
              />
            </FilterRow>
          )}

          <PanelTable
            columns={REFUND_COLUMNS[isSearching ? "ALL" : tab]}
            rows={query.isError ? NO_ROWS : rows}
            rowKey={(item) => item.refundTaskId}
            selectedKey={null}
            opensDetail
            onSelect={(refundTaskId) =>
              navigate(refundDetailPath(refundTaskId), {
                state: { listSearch: search },
              })
            }
            placeholder={
              isSearching && list.isSuccess ? (
                <SearchEmpty
                  keyword={keyword}
                  noun="환불이"
                  hint="환불번호, 주문번호, 접수번호, 소비자 이름, 연락처 뒤 4자리, PG 거래번호로 찾습니다"
                  onClear={() => setParams({ keyword: "" })}
                />
              ) : (
                <ListPlaceholder
                  isError={query.isError}
                  isPending={query.isPending}
                  onRetry={query.refetch}
                  emptyTitle={EMPTY_TITLE[tab]}
                />
              )
            }
            scrollKey={[search, tab].join("|")}
          />
          {!isBlank && !isConsumer && (
            <PanelPager
              page={page}
              totalPages={list.data?.pageInfo.totalPages ?? 1}
              onChange={(next) => setParams({ page: next })}
            />
          )}
        </PanelMain>
      </SplitPanel>
    </>
  );
}
