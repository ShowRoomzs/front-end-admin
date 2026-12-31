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
  CLAIM_ISSUE_KIND,
  CLAIM_LIST_DEFAULTS,
  CLAIM_PERIODS,
  CLAIM_REASON_OPTIONS,
  CLAIM_SORT_OPTIONS,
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
import type { ClaimListItem, ClaimListTab } from "@/features/claim/types";
import {
  hasPeriod,
  resolveClaimParams,
  toClaimQuery,
} from "@/features/claim/utils/params";
import { useConsumerDetail } from "@/features/consumer/hooks/useConsumerDetail";
import { FilterCombobox } from "@/features/order/components/shared/FilterCombobox";
import {
  FilterChip,
  FilterRow,
  FilterSelect,
  SearchResultBar,
} from "@/features/order/components/shared/FilterParts";
import {
  ListPlaceholder,
  SearchEmpty,
} from "@/features/order/components/shared/ListPlaceholder";
import { useGetOrderBrandOptions } from "@/features/order/hooks/useOrderQueries";
import { useClaimIssues } from "@/features/order/hooks/useOrderTasks";
import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

const NO_ROWS: Array<ClaimListItem> = [];
const OVERDUE_OPTIONS = {
  COLLECTING: "회수 기록 없음",
  INSPECTION: "검수 기한 지남",
  RESHIP: "재발송 기한 지남",
};

/** 반품·교환(시안 06b rev.17) — 처리할 일부터 보이고, 줄을 누르면 상세로 간다 */
export default function ClaimList() {
  const { params, setParams } = useListUrlState(CLAIM_LIST_DEFAULTS);
  const state = resolveClaimParams(params);
  const { tab, keyword, page, size } = state;
  const isSearching = keyword !== "";
  const isTask = tab === "TASK" && !isSearching;
  const navigate = useNavigate();
  const { search } = useLocation();

  const { tasks, ...taskQuery } = useClaimTasks();
  const counts = useClaimCounts(state);
  const issueTab =
    !isSearching && tab in CLAIM_ISSUE_KIND
      ? (tab as keyof typeof CLAIM_ISSUE_KIND)
      : null;
  const issues = useClaimIssues(
    issueTab ? CLAIM_ISSUE_KIND[issueTab] : undefined
  );
  // 어떤 건이 늦었는지 서버가 주지 않으면 이 조건을 두지 않는다
  const hasOverdueFilter = issueTab !== null && issues.data !== null;
  const isOverdueOnly = state.overdue && hasOverdueFilter;
  const list = useGetClaimList(
    toClaimQuery(state, tab === "TASK" ? "ALL" : tab),
    !isTask && !isSearching && !isOverdueOnly
  );
  const found = useGetClaimSearch(keyword, page, size);
  const active = isSearching ? found : list;
  const stage = useOverdueClaims(
    toClaimQuery(state, issueTab ?? "INSPECTION"),
    isOverdueOnly
  );
  const { data: brands } = useGetOrderBrandOptions(!isTask);
  const consumer = useConsumerDetail(
    state.userId ? Number(state.userId) : null
  );

  const overdueRows = (stage.data ?? NO_ROWS).filter(({ claim }) =>
    issues.data?.has(claim.claimId)
  );
  const shown = isOverdueOnly
    ? {
        rows: overdueRows.slice((page - 1) * size, page * size),
        totalPages: Math.ceil(overdueRows.length / size),
        isError: stage.isError || issues.isError,
        isPending: stage.isPending || issues.isPending,
        refetch: () => Promise.all([stage.refetch(), issues.refetch()]),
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
          placeholder="접수번호 · 주문번호 · 소비자 · 브랜드"
          onSearch={(value) => setParams({ keyword: value })}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={CLAIM_TABS.map((value) => ({
              value,
              label: CLAIM_TAB_LABEL[value],
              count:
                value === "TASK"
                  ? taskQuery.isPending || taskQuery.isError
                    ? undefined
                    : tasks.length
                  : counts[value],
              isUrgent:
                value === "TASK" &&
                tasks.some(
                  ({ dueAt }) => dueAt && new Date(dueAt) < new Date()
                ),
            }))}
            // 검색 결과는 어느 칸에도 속하지 않는다
            value={isSearching ? ("" as ClaimListTab) : tab}
            onChange={(value) =>
              setParams({ tab: value, keyword: "", overdue: "" })
            }
          >
            {(isTask ? tasks.length > 0 : !isBlank) && (
              <>
                {isTask && <DueSortSelect />}
                {!isTask && !isSearching && !isOverdueOnly && (
                  <PanelSelect
                    ariaLabel="정렬"
                    value={state.sort}
                    options={CLAIM_SORT_OPTIONS}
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
              {isSearching ? (
                (rows.length > 0 || shown.isPending) && (
                  <SearchResultBar
                    keyword={keyword}
                    total={active.data?.pageInfo.totalResults}
                    note="최근 1년에서 찾았습니다"
                    onClear={() => setParams({ keyword: "" })}
                  />
                )
              ) : (
                <FilterRow>
                  {hasPeriod(tab) && (
                    <FilterSelect
                      ariaLabel="신청일"
                      value={state.period}
                      options={CLAIM_PERIODS}
                      onChange={(period) => setParams({ period, tab })}
                    />
                  )}
                  <FilterSelect
                    ariaLabel="유형"
                    value={state.type}
                    options={CLAIM_TYPE_OPTIONS}
                    onChange={(type) => setParams({ type, tab })}
                  />
                  <FilterCombobox
                    noun="브랜드"
                    width={150}
                    value={state.marketId}
                    options={brands ?? []}
                    onChange={(marketId) => setParams({ marketId, tab })}
                  />
                  <FilterSelect
                    ariaLabel="사유"
                    value={state.reason}
                    options={CLAIM_REASON_OPTIONS}
                    onChange={(reason) => setParams({ reason, tab })}
                  />
                  {hasOverdueFilter && (
                    <FilterSelect
                      ariaLabel="기한"
                      value={isOverdueOnly ? "true" : ""}
                      options={[
                        { value: "", label: "기한 전체" },
                        { value: "true", label: OVERDUE_OPTIONS[issueTab] },
                      ]}
                      onChange={(overdue) => setParams({ overdue, tab })}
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
                columns={claimColumns(state, issues.data)}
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
                      hint="접수번호, 주문번호, 소비자 이름, 브랜드로 찾습니다"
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
