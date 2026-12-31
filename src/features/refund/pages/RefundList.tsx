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
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import { useConsumerDetail } from "@/features/consumer/hooks/useConsumerDetail";
import {
  FilterChip,
  FilterRow,
  SearchResultBar,
} from "@/features/order/components/shared/FilterParts";
import {
  ListPlaceholder,
  SearchEmpty,
} from "@/features/order/components/shared/ListPlaceholder";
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
  useGetRefundList,
  useGetRefundSearch,
} from "@/features/refund/hooks/useAdminRefund";
import { useActiveRefunds } from "@/features/refund/hooks/useRefundTasks";
import type { RefundItem, RefundListTab } from "@/features/refund/types";
import {
  resolveRefundParams,
  toDoneQuery,
} from "@/features/refund/utils/params";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const NO_ROWS: Array<RefundItem> = [];
const EMPTY_TITLE: Record<Exclude<RefundListTab, "VOID">, string> = {
  TASK: "처리할 일이 없습니다",
  WAITING: "기다리는 환불이 없습니다",
  DONE: "조건에 맞는 환불이 없습니다",
  ALL: "조건에 맞는 환불이 없습니다",
};

/** 환불 관리(시안 06c rev.18) — 처리할 일부터 보이고, 줄을 누르면 상세로 간다 */
export default function RefundList() {
  const { params, setParams } = useListUrlState(REFUND_LIST_DEFAULTS);
  const state = resolveRefundParams(params);
  const { tab, keyword, page, size, route, brand, userId } = state;
  const isSearching = keyword !== "";
  const navigate = useNavigate();
  const { search } = useLocation();

  const active = useActiveRefunds(userId);
  const isLocal = tab === "TASK" || tab === "WAITING";
  // 환불 완료 목록은 서버가 브랜드로 좁혀 주지 않아 처리할 일 · 기다리는 중에만 있다
  const brandFilter = isLocal ? brand : "";
  const narrow = (items: Array<RefundItem> = NO_ROWS) =>
    items.filter(
      (item) =>
        (!route || item.route === route) &&
        (!brandFilter || item.brandName === brandFilter)
    );
  const tasks = narrow(active.data?.tasks);
  const waiting = narrow(active.data?.waiting);
  const brandOptions = [
    { value: "", label: "브랜드 전체" },
    ...[
      ...new Set([
        ...(active.data
          ? [...active.data.tasks, ...active.data.waiting]
          : NO_ROWS
        ).map((item) => item.brandName),
        ...(brand ? [brand] : []),
      ]),
    ]
      .sort((a, b) => a.localeCompare(b, "ko"))
      .map((name) => ({ value: name, label: name })),
  ];
  // 환불 완료 숫자는 어느 칸에서든 보인다
  const done = useGetRefundList(toDoneQuery(state));
  const found = useGetRefundSearch(keyword);
  const consumer = useConsumerDetail(userId ? Number(userId) : null);

  const doneRows = done.data?.content ?? NO_ROWS;
  const doneCount = done.data?.pageInfo.totalResults;
  const openCount = active.data && tasks.length + waiting.length;
  const local = tab === "TASK" ? tasks : waiting;

  // 환불번호를 끝까지 적었으면 바로 상세를 연다
  const exact =
    isSearching &&
    found.data?.length === 1 &&
    found.data[0].refundNo === keyword.toUpperCase()
      ? found.data[0].refundTaskId
      : null;
  useEffect(() => {
    if (exact !== null) navigate(refundDetailPath(exact), { replace: true });
  }, [exact, navigate]);

  const sources = isSearching
    ? [found]
    : isLocal
      ? [active]
      : tab === "ALL"
        ? [active, done]
        : [done];
  const query = {
    isError: sources.some((source) => source.isError),
    isPending: sources.some((source) => source.isPending),
    isSuccess: sources.every((source) => source.isSuccess),
    refetch: () => Promise.all(sources.map((source) => source.refetch())),
  };
  const rows = isSearching
    ? (found.data ?? NO_ROWS)
    : isLocal
      ? local.slice((page - 1) * size, page * size)
      : tab === "ALL" && page === 1
        ? // 할 일이 먼저, 그다음 최근에 처리한 순
          [...tasks, ...waiting, ...doneRows]
        : doneRows;
  const totalPages = isSearching
    ? 1
    : isLocal
      ? Math.ceil(local.length / size)
      : (done.data?.pageInfo.totalPages ?? 1);
  const isBlank = query.isError || (query.isSuccess && rows.length === 0);

  // 빈 목록이라도 조건을 골라 비었으면 조건을 바꿀 수 있어야 한다
  const hasControls = !isBlank || !isLocal || !!route || !!brandFilter;

  const counts: Record<RefundListTab, number | undefined> = {
    TASK: active.data && tasks.length,
    WAITING: active.data && waiting.length,
    DONE: doneCount,
    VOID: undefined,
    ALL:
      openCount !== undefined && doneCount !== undefined
        ? openCount + doneCount
        : undefined,
  };
  const tabs = REFUND_TABS.filter(
    // 「기다리는 중」은 있을 때만 나온다
    (value) => value !== "WAITING" || waiting.length > 0 || tab === "WAITING"
  );

  return (
    <>
      <PageTitleBar title="환불 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="환불 검색"
          placeholder="환불번호 · 주문번호 · PG 거래번호"
          onSearch={(value) => setParams({ keyword: value })}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={tabs.map((value) => ({
              value,
              label: REFUND_TAB_LABEL[value],
              count: counts[value],
              isUrgent:
                value === "TASK" &&
                tasks.some((item) => item.status === "FAILED"),
            }))}
            // 검색 결과는 어느 칸에도 속하지 않는다
            value={isSearching ? ("" as RefundListTab) : tab}
            onChange={(value) => setParams({ tab: value, keyword: "" })}
          >
            {!isSearching && tab !== "VOID" && hasControls && (
              <>
                {!isLocal && (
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
                {isLocal && (
                  <PanelSelect
                    ariaLabel="브랜드"
                    value={brand}
                    options={brandOptions}
                    onChange={(value) => setParams({ brand: value, tab })}
                  />
                )}
                {!isLocal && (
                  <PanelSelect
                    ariaLabel="정렬"
                    value={state.sort}
                    options={REFUND_SORT_OPTIONS}
                    onChange={(sort) => setParams({ sort, tab })}
                  />
                )}
                <PanelSizeSelect
                  value={size}
                  onChange={(value) => setParams({ size: value })}
                />
              </>
            )}
          </PanelToolbar>

          {isSearching
            ? (rows.length > 0 || found.isPending) && (
                <SearchResultBar
                  keyword={keyword}
                  total={found.data?.length}
                  note="전체 기간에서 찾았습니다"
                  onClear={() => setParams({ keyword: "" })}
                />
              )
            : tab !== "VOID" &&
              userId && (
                <FilterRow>
                  <FilterChip
                    label="소비자"
                    value={consumer.data?.identity.name ?? `#${userId}`}
                    onRemove={() => setParams({ userId: "", tab })}
                  />
                </FilterRow>
              )}

          {tab === "VOID" && !isSearching ? (
            <PanelEmpty title="환불 거절 목록은 준비 중입니다">
              거절한 환불은 주문 상세의 처리 이력에서 볼 수 있습니다
            </PanelEmpty>
          ) : (
            <PanelTable
              columns={
                REFUND_COLUMNS[isSearching || tab === "VOID" ? "ALL" : tab]
              }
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
                isSearching && found.isSuccess ? (
                  <SearchEmpty
                    keyword={keyword}
                    noun="환불이"
                    hint="환불번호, 주문번호, 결제번호, PG 거래번호를 끝까지 적어 주세요"
                    onClear={() => setParams({ keyword: "" })}
                  />
                ) : (
                  <ListPlaceholder
                    isError={query.isError}
                    isPending={query.isPending}
                    onRetry={query.refetch}
                    emptyTitle={EMPTY_TITLE[tab === "VOID" ? "ALL" : tab]}
                  />
                )
              }
              scrollKey={[search, tab].join("|")}
            />
          )}
          {!isBlank && (isSearching || tab !== "VOID") && (
            <PanelPager
              page={page}
              totalPages={totalPages}
              onChange={(next) => setParams({ page: next })}
            />
          )}
        </PanelMain>
      </SplitPanel>
    </>
  );
}
