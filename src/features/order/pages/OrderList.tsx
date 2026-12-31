import { PageTitleBar } from "@/common/components/Panel/PageTitleBar";
import { PanelPager, PanelTable } from "@/common/components/Panel/PanelTable";
import {
  DueSortSelect,
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { useConsumerDetail } from "@/features/consumer/hooks/useConsumerDetail";
import { orderColumns } from "@/features/order/components/list/orderColumns";
import {
  OrderFilterBar,
  OrderFilterChips,
} from "@/features/order/components/list/OrderFilters";
import { OrderSearch } from "@/features/order/components/list/OrderSearch";
import { OrderTaskPanel } from "@/features/order/components/list/OrderTaskPanel";
import { SearchResultBar } from "@/features/order/components/shared/FilterParts";
import {
  ListPlaceholder,
  SearchEmpty,
} from "@/features/order/components/shared/ListPlaceholder";
import {
  ORDER_LIST_DEFAULTS,
  ORDER_SORT_OPTIONS,
  ORDER_TAB_LABEL,
  ORDER_TABS,
  orderDetailPath,
} from "@/features/order/constants/params";
import {
  useGetOrderList,
  useGetOrderSearch,
  useGetOrderSummary,
} from "@/features/order/hooks/useOrderQueries";
import {
  useOrderIssues,
  useOrderTasks,
  useTaskOrders,
} from "@/features/order/hooks/useOrderTasks";
import type { AdminOrderListItem, OrderListTab } from "@/features/order/types";
import {
  resolveOrderParams,
  toFilterQuery,
  toListQuery,
  toSummaryQuery,
} from "@/features/order/utils/params";
import { groupTasks } from "@/features/order/utils/tasks";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

const NO_ROWS: Array<AdminOrderListItem> = [];
const rowKey = (order: AdminOrderListItem) => order.orderId;

/** 주문 관리(시안 06a rev.15) — 처리할 일부터 보이고, 줄을 누르면 상세로 간다 */
export default function OrderList() {
  const { params, setParams } = useListUrlState(ORDER_LIST_DEFAULTS);
  const state = resolveOrderParams(params);
  const { tab, keyword, page, size } = state;
  const isSearching = keyword !== "";
  const isTask = tab === "TASK" && !isSearching;
  const navigate = useNavigate();
  const { search } = useLocation();

  const filter = toFilterQuery(state);
  const hasFilter = Object.values(filter).some((value) => value !== undefined);
  const { marketId, ...orderFilter } = filter;
  const hasOrderFilter = Object.values(orderFilter).some(
    (value) => value !== undefined
  );

  // 처리할 일 — 메뉴 숫자와 같은 값이고, 조건을 고르면 여기서만 좁힌다
  const tasks = useOrderTasks();
  const brandTasks = (tasks.data ?? []).filter(
    (task) => !marketId || task.marketId === marketId
  );
  const taskOrders = useTaskOrders(brandTasks, orderFilter);
  const shownTasks = hasOrderFilter
    ? brandTasks.filter((task) => taskOrders.data?.has(task.deliveryGroupId))
    : brandTasks;
  const taskRows = groupTasks(shownTasks, taskOrders.data);

  const summary = useGetOrderSummary(toSummaryQuery(state));
  // 배송 이상은 결제일과 상관없이 전부 센다
  const issueSummary = useGetOrderSummary(filter);
  const list = useGetOrderList(
    toListQuery(state),
    !isTask && !isSearching && state.only !== "SHIP_OVERDUE"
  );
  const found = useGetOrderSearch(keyword, page, size);
  const active = isSearching ? found : list;
  const issues = useOrderIssues(
    isSearching
      ? undefined
      : tab === "ISSUE"
        ? "DELIVERY"
        : tab === "NEW" || tab === "PREPARING"
          ? "SHIP"
          : undefined
  );
  // 발송 기한 지남 — 서버 목록에 이 조건이 없어 늦어진 하위주문의 주문만 모은다
  const isOverdueOnly = state.only === "SHIP_OVERDUE" && !isSearching;
  const overdue = isOverdueOnly
    ? [...(issues.data?.values() ?? [])].filter(
        (item) => !marketId || item.marketId === marketId
      )
    : [];
  const overdueOrders = useTaskOrders(overdue, orderFilter);
  const consumer = useConsumerDetail(
    state.userId ? Number(state.userId) : null
  );

  if (/^[1-9]\d*$/.test(params.orderId)) {
    return <Navigate replace to={orderDetailPath(Number(params.orderId))} />;
  }

  const statusCounts = summary.data?.statusCounts;
  const counts: Record<OrderListTab, number | undefined> = {
    TASK: tasks.data ? shownTasks.length : undefined,
    ISSUE: issueSummary.data?.tabCounts.DELIVERY_ISSUE,
    NEW: statusCounts?.NEW,
    PREPARING: statusCounts?.PREPARING,
    SHIPPING: statusCounts?.SHIPPING,
    DELIVERED: statusCounts?.DELIVERED,
    CONFIRMED: statusCounts?.CONFIRMED,
    CANCEL: statusCounts?.CANCELLED,
    ALL: summary.data?.tabCounts.ALL,
  };
  const overdueRows = [
    ...new Map(
      overdue.flatMap((item) => {
        const order = overdueOrders.data?.get(item.deliveryGroupId)?.order;
        return order ? [[order.orderId, order] as const] : [];
      })
    ).values(),
  ];
  const shown = isOverdueOnly
    ? {
        rows: overdueRows.slice((page - 1) * size, page * size),
        total: overdueRows.length,
        totalPages: Math.ceil(overdueRows.length / size),
        isError: issues.isError || overdueOrders.isError,
        isPending: issues.isPending || overdueOrders.isLoading,
        refetch: () => Promise.all([issues.refetch(), overdueOrders.refetch()]),
      }
    : {
        rows: active.data?.content ?? NO_ROWS,
        total: active.data?.pageInfo.totalResults,
        totalPages: active.data?.pageInfo.totalPages ?? 1,
        isError: active.isError,
        isPending: active.isPending,
        refetch: active.refetch,
      };
  const { rows } = shown;
  // 못 받은 것을 「0건」으로 적지 않는다
  const total = shown.isError || shown.isPending ? undefined : shown.total;
  const isBlank = shown.isError || (!shown.isPending && rows.length === 0);
  const scrollKey = [search, tab].join("|");
  const goPage = (next: number) => setParams({ page: next });

  return (
    <>
      <PageTitleBar title="주문 관리">
        <OrderSearch
          key={keyword}
          keyword={keyword}
          onSearch={(value) => setParams({ keyword: value })}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={ORDER_TABS.map((value) => ({
              value,
              label: ORDER_TAB_LABEL[value],
              count: counts[value],
              isUrgent: value === "TASK" && shownTasks.length > 0,
            }))}
            // 검색 결과는 어느 칸에도 속하지 않는다
            value={isSearching ? ("" as OrderListTab) : tab}
            onChange={(value) =>
              setParams({
                tab: value,
                period: state.period,
                keyword: "",
                only: "",
                cancelRequested: "",
              })
            }
          >
            {(isTask ? taskRows.length > 0 : !isBlank) && (
              <>
                {isTask && <DueSortSelect />}
                {!isTask &&
                  !isSearching &&
                  !isOverdueOnly &&
                  tab !== "ISSUE" && (
                    <PanelSelect
                      ariaLabel="정렬"
                      value={state.sort}
                      options={ORDER_SORT_OPTIONS}
                      onChange={(sort) => setParams({ sort })}
                    />
                  )}
                <PanelSizeSelect
                  value={size}
                  onChange={(value) => setParams({ size: value })}
                />
              </>
            )}
          </PanelToolbar>

          {isTask ? (
            <OrderTaskPanel
              rows={taskRows.slice((page - 1) * size, page * size)}
              scrollKey={scrollKey}
              query={{
                isError: tasks.isError || taskOrders.isError,
                isPending: tasks.isPending || taskOrders.isLoading,
                refetch: () =>
                  Promise.all([tasks.refetch(), taskOrders.refetch()]),
              }}
              page={page}
              totalPages={Math.ceil(taskRows.length / size)}
              onChangePage={goPage}
              filters={
                hasFilter && (
                  <>
                    <OrderFilterBar state={state} onChange={setParams} />
                    <OrderFilterChips
                      state={state}
                      total={shownTasks.length}
                      consumerName={consumer.data?.identity.name ?? undefined}
                      onChange={setParams}
                    />
                  </>
                )
              }
            />
          ) : (
            <>
              {isSearching ? (
                (rows.length > 0 || shown.isPending) && (
                  <SearchResultBar
                    keyword={keyword}
                    total={total}
                    note="전체 기간에서 찾았습니다"
                    onClear={() => setParams({ keyword: "" })}
                  />
                )
              ) : (
                <>
                  <OrderFilterBar state={state} onChange={setParams} />
                  <OrderFilterChips
                    state={state}
                    total={total}
                    consumerName={consumer.data?.identity.name ?? undefined}
                    onChange={setParams}
                  />
                </>
              )}
              <PanelTable
                columns={orderColumns(state, issues.data)}
                rows={shown.isError ? NO_ROWS : rows}
                rowKey={rowKey}
                selectedKey={null}
                opensDetail
                onSelect={(orderId) =>
                  navigate(orderDetailPath(orderId), {
                    state: { listSearch: search },
                  })
                }
                placeholder={
                  isSearching && active.isSuccess ? (
                    <SearchEmpty
                      keyword={keyword}
                      noun="주문이"
                      hint="주문번호, 받는 사람, 브랜드, 송장번호, PG 거래번호로 찾습니다"
                      onClear={() => setParams({ keyword: "" })}
                    />
                  ) : (
                    <ListPlaceholder
                      isError={shown.isError}
                      isPending={shown.isPending}
                      onRetry={shown.refetch}
                      emptyTitle={
                        tab === "ISSUE"
                          ? "배송 이상이 없습니다"
                          : "조건에 맞는 주문이 없습니다"
                      }
                    />
                  )
                }
                scrollKey={scrollKey}
              />
              {!isBlank && (
                <PanelPager
                  page={page}
                  totalPages={shown.totalPages}
                  onChange={goPage}
                />
              )}
            </>
          )}
        </PanelMain>
      </SplitPanel>
    </>
  );
}
