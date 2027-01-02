import {
  PageTitleBar,
  PanelSearch,
} from "@/common/components/Panel/PageTitleBar";
import { PanelPager, PanelTable } from "@/common/components/Panel/PanelTable";
import {
  DueSortSelect,
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import {
  CLAIM_TASK_COLUMNS,
  claimColumns,
} from "@/features/claim/components/list/claimColumns";
import {
  CLAIM_LIST_DEFAULTS,
  CLAIM_OVERDUE_LABEL,
  CLAIM_PERIODS,
  CLAIM_REASON_OPTIONS,
  CLAIM_TAB_LABEL,
  CLAIM_TABS,
  CLAIM_TYPE_OPTIONS,
  claimDetailPath,
} from "@/features/claim/constants/params";
import {
  useClaimCounts,
  useGetClaimList,
  useGetClaimSearch,
} from "@/features/claim/hooks/useAdminClaimQueries";
import {
  useClaimTasks,
  useOverdueClaims,
} from "@/features/claim/hooks/useClaimTasks";
import type {
  ClaimListItem,
  ClaimListTab,
  ClaimTask,
} from "@/features/claim/types";
import {
  claimSortOptions,
  hasPeriod,
  resolveClaimParams,
  toClaimQuery,
} from "@/features/claim/utils/params";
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
import { useGetOrderBrandOptions } from "@/features/order/hooks/useOrderQueries";
import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

const NO_ROWS: Array<ClaimListItem> = [];
const NO_TASKS: Array<ClaimTask> = [];

/** 반품·교환(시안 06b rev.17) — 처리할 일부터 보이고, 줄을 누르면 상세로 간다 */
export default function ClaimList() {
  const { params, setParams } = useListUrlState(CLAIM_LIST_DEFAULTS);
  const state = resolveClaimParams(params);
  const { tab, keyword, page, size } = state;
  const isSearching = keyword !== "";
  const isTask = tab === "TASK" && !isSearching;
  const navigate = useNavigate();
  const { search } = useLocation();

  const taskQuery = useClaimTasks();
  const tasks = taskQuery.data ?? NO_TASKS;
  const disputeDues = new Map(tasks.map((task) => [task.claimId, task.dueAt]));
  const counts = useClaimCounts(state);
  const overdueLabel = isSearching ? undefined : CLAIM_OVERDUE_LABEL[tab];
  const isOverdueOnly = state.overdue && !isSearching;
  const query = toClaimQuery(state, tab === "TASK" ? "ALL" : tab);
  const list = useGetClaimList(
    query,
    !isTask && !isSearching && !isOverdueOnly
  );
  const found = useGetClaimSearch(keyword, page, size);
  const active = isSearching ? found : list;
  const overdue = useOverdueClaims(query, isOverdueOnly);
  const { data: brands } = useGetOrderBrandOptions(!isTask);
  const consumer = useConsumerDetail(
    state.userId ? Number(state.userId) : null
  );

  const overdueRows = overdue.data ?? NO_ROWS;
  const shown = isOverdueOnly
    ? {
        rows: overdueRows.slice((page - 1) * size, page * size),
        totalPages: Math.ceil(overdueRows.length / size),
        isError: overdue.isError,
        isPending: overdue.isPending,
        refetch: overdue.refetch,
      }
    : {
        rows: active.data?.content ?? NO_ROWS,
        totalPages: active.data?.pageInfo.totalPages ?? 1,
        isError: active.isError,
        isPending: active.isPending,
        refetch: active.refetch,
      };
  const { rows } = shown;
  // 접수번호를 끝까지 적었으면 바로 상세를 연다
  const exact =
    isSearching &&
    rows.length === 1 &&
    rows[0].claim.claimNumber === keyword.toUpperCase()
      ? rows[0].claim.claimId
      : null;
  useEffect(() => {
    if (exact !== null) navigate(claimDetailPath(exact), { replace: true });
  }, [exact, navigate]);

  if (/^[1-9]\d*$/.test(params.claimId)) {
    return <Navigate replace to={claimDetailPath(Number(params.claimId))} />;
  }

  const isBlank = shown.isError || (!shown.isPending && rows.length === 0);
  const scrollKey = [search, tab].join("|");
  const goPage = (next: number) => setParams({ page: next });
  const openDetail = (claimId: number) =>
    navigate(claimDetailPath(claimId), { state: { listSearch: search } });
  const consumerChip = state.userId && {
    label: state.openOnly ? "끝나지 않은 신청 · 소비자" : "소비자",
    value: consumer.data?.identity.name ?? `#${state.userId}`,
  };

  return (
    <>
      <PageTitleBar title="반품·교환">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="반품·교환 검색"
          placeholder="접수번호 · 주문번호 · 소비자 · 연락처 뒤 4자리 · 송장번호"
          onSearch={(value) => setParams({ keyword: value })}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={CLAIM_TABS.map((value) => ({
              value,
              label: CLAIM_TAB_LABEL[value],
              count: value === "TASK" ? taskQuery.data?.length : counts[value],
              isUrgent: value === "TASK" && tasks.some((task) => task.overdue),
            }))}
            // 검색 결과는 어느 칸에도 속하지 않는다
            value={isSearching ? ("" as ClaimListTab) : tab}
            onChange={(value) =>
              setParams({ tab: value, keyword: "", overdue: "", sort: "" })
            }
          >
            {!isTask && !isSearching && (
              <>
                {hasPeriod(tab) && (
                  <PanelSelect
                    ariaLabel="신청일"
                    value={state.period}
                    options={CLAIM_PERIODS}
                    onChange={(period) => setParams({ period, tab })}
                  />
                )}
                <PanelSelect
                  ariaLabel="유형"
                  value={state.type}
                  options={CLAIM_TYPE_OPTIONS}
                  onChange={(type) => setParams({ type, tab })}
                />
                <PanelSelect
                  ariaLabel="브랜드"
                  value={state.marketId}
                  options={[
                    { value: "", label: "브랜드 전체" },
                    ...(brands ?? []).map(({ id, name }) => ({
                      value: id,
                      label: name,
                    })),
                  ]}
                  onChange={(marketId) => setParams({ marketId, tab })}
                />
                <PanelSelect
                  ariaLabel="사유"
                  value={state.reason}
                  options={CLAIM_REASON_OPTIONS}
                  onChange={(reason) => setParams({ reason, tab })}
                />
              </>
            )}
            {!isSearching && (isTask ? tasks.length > 0 : !isBlank) && (
              <>
                {isTask && <DueSortSelect />}
                {!isTask && !isOverdueOnly && (
                  <PanelSelect
                    ariaLabel="정렬"
                    value={state.sort}
                    options={claimSortOptions(tab)}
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

          {isTask ? (
            <>
              <PanelTable
                columns={CLAIM_TASK_COLUMNS}
                rows={
                  taskQuery.isError
                    ? []
                    : tasks.slice((page - 1) * size, page * size)
                }
                rowKey={(task) => task.claimId}
                selectedKey={null}
                opensDetail
                onSelect={openDetail}
                placeholder={
                  <ListPlaceholder
                    isError={taskQuery.isError}
                    isPending={taskQuery.isPending}
                    onRetry={taskQuery.refetch}
                    emptyTitle="처리할 일이 없습니다"
                  />
                }
                scrollKey={scrollKey}
              />
              <PanelPager
                page={page}
                totalPages={Math.ceil(tasks.length / size)}
                onChange={goPage}
              />
            </>
          ) : (
            <>
              {isSearching
                ? (rows.length > 0 || shown.isPending) && (
                    <SearchResultBar
                      keyword={keyword}
                      total={active.data?.pageInfo.totalResults}
                      note="전체 기간에서 찾았습니다"
                      onClear={() => setParams({ keyword: "" })}
                    />
                  )
                : (consumerChip || (isOverdueOnly && overdueLabel)) && (
                    <FilterRow>
                      {isOverdueOnly && overdueLabel && (
                        <FilterChip
                          label="기한"
                          value={overdueLabel}
                          onRemove={() => setParams({ overdue: "", tab })}
                        />
                      )}
                      {consumerChip && (
                        <FilterChip
                          {...consumerChip}
                          onRemove={() =>
                            setParams({ userId: "", openOnly: "", tab })
                          }
                        />
                      )}
                    </FilterRow>
                  )}
              <PanelTable
                columns={claimColumns(state, disputeDues, rows)}
                rows={shown.isError ? NO_ROWS : rows}
                rowKey={(item) => item.claim.claimId}
                selectedKey={null}
                opensDetail
                onSelect={openDetail}
                placeholder={
                  isSearching && active.isSuccess ? (
                    <SearchEmpty
                      keyword={keyword}
                      noun="반품·교환이"
                      hint="접수번호, 주문번호, 소비자 이름, 연락처 뒤 4자리, 송장번호로 찾습니다"
                      onClear={() => setParams({ keyword: "" })}
                    />
                  ) : (
                    <ListPlaceholder
                      isError={shown.isError}
                      isPending={shown.isPending}
                      onRetry={shown.refetch}
                      emptyTitle="조건에 맞는 반품·교환이 없습니다"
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
