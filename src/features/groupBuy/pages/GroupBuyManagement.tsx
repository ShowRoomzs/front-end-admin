import {
  PageTitleBar,
  PanelSearch,
  type FromListState,
} from "@/common/components/Panel/PageTitleBar";
import { PanelPager, PanelTable } from "@/common/components/Panel/PanelTable";
import {
  PanelSelect,
  PanelSizeSelect,
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import ListPlaceholder from "@/features/contract/components/shared/ListPlaceholder";
import { useOpenTabWithResults } from "@/features/contract/hooks/useOpenTabWithResults";
import {
  beforeColumns,
  closedColumns,
  sellingColumns,
  taskColumns,
} from "@/features/groupBuy/constants/columns";
import {
  GROUP_BUY_LIST_DEFAULTS,
  GROUP_BUY_LIST_PATH,
  GROUP_BUY_SALES_SIZES,
  GROUP_BUY_SERVER_MAX_SIZE,
  GROUP_BUY_SORT,
  type GroupBuyListTab,
} from "@/features/groupBuy/constants/params";
import {
  useGetAdminGroupBuyList,
  useGetAdminGroupBuySummary,
} from "@/features/groupBuy/hooks/useAdminGroupBuy";
import {
  useClosedGroupBuys,
  useGroupBuyDetails,
  useGroupBuysBeforeStart,
  useGroupBuyTasks,
} from "@/features/groupBuy/hooks/useGroupBuyTasks";
import type {
  AdminGroupBuyListItem,
  AdminGroupBuyTab,
} from "@/features/groupBuy/types";
import { useLocation, useNavigate } from "react-router-dom";

const TAB_ORDER: Array<GroupBuyListTab> = [
  "task",
  "before",
  "selling",
  "closed",
];
const NO_ITEMS: Array<AdminGroupBuyListItem> = [];

/**
 * 공구 관리(시안 17) — 운영팀이 하는 일이 첫 탭이고, 줄을 누르면 상세가 열린다.
 * 판매 중만 서버가 쪽을 나누고, 나머지는 모두 받아 여기서 순서를 세운다.
 */
export default function GroupBuyManagement() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { params, setParams } = useListUrlState(GROUP_BUY_LIST_DEFAULTS);
  const { tab, keyword, page } = params;
  // 판매 값이 있는 두 탭은 줄마다 상세를 받으므로 50개까지만 보인다
  const hasSales = tab === "selling" || tab === "closed";
  const size = hasSales
    ? Math.min(params.size, GROUP_BUY_SERVER_MAX_SIZE)
    : params.size;

  const summary = useGetAdminGroupBuySummary();
  const tasks = useGroupBuyTasks(keyword);
  // 검색하면 숫자도 검색 결과로 바뀌므로 보지 않는 탭도 함께 묻는다
  const before = useGroupBuysBeforeStart(
    keyword,
    tab === "before" || !!keyword
  );
  const closed = useClosedGroupBuys(keyword, tab === "closed" || !!keyword);
  const selling = useGetAdminGroupBuyList(
    {
      tab: "IN_PROGRESS",
      keyword,
      sort: "END_AT_ASC",
      page: tab === "selling" ? page : 1,
      size: Math.min(size, GROUP_BUY_SERVER_MAX_SIZE),
    },
    tab === "selling" || !!keyword
  );

  const tabCounts = summary.data?.tabCounts;
  const sumOf = (...tabs: Array<AdminGroupBuyTab>) =>
    tabCounts && tabs.reduce((sum, name) => sum + (tabCounts[name] ?? 0), 0);
  const counts: Record<GroupBuyListTab, number | undefined> = keyword
    ? {
        task: tasks.isSuccess ? tasks.rows.length : undefined,
        before: before.isSuccess ? before.rows.length : undefined,
        selling: selling.data?.pageInfo.totalResults,
        closed: closed.isSuccess ? closed.rows.length : undefined,
      }
    : {
        task: summary.data?.actionRequiredCount,
        before: sumOf("PREPARING", "READY"),
        selling: sumOf("IN_PROGRESS"),
        closed: sumOf("ENDED", "SETTLED", "SUSPENDED"),
      };

  const markSearched = useOpenTabWithResults({
    tab,
    order: TAB_ORDER,
    counts,
    isCounted:
      tasks.isSuccess &&
      before.isSuccess &&
      closed.isSuccess &&
      selling.isSuccess &&
      !selling.isPlaceholderData,
    onOpen: (next) => setParams({ tab: next }),
  });

  const start = (page - 1) * size;
  const taskRows = tasks.rows.slice(start, start + size);
  const itemRows =
    tab === "selling"
      ? (selling.data?.content ?? NO_ITEMS)
      : tab === "task"
        ? NO_ITEMS
        : { before, closed }[tab].rows.slice(start, start + size);
  const details = useGroupBuyDetails(
    hasSales ? itemRows.map((item) => item.groupBuyId) : []
  );

  const query = { task: tasks, before, selling, closed }[tab];
  const totalPages =
    tab === "selling"
      ? (selling.data?.pageInfo.totalPages ?? 1)
      : Math.ceil({ task: tasks, before, closed }[tab].rows.length / size);

  const table = {
    selectedKey: null,
    opensDetail: true,
    onSelect: (groupBuyId: number) =>
      navigate(`${GROUP_BUY_LIST_PATH}/${groupBuyId}`, {
        state: { listSearch: search } satisfies FromListState,
      }),
    scrollKey: [tab, keyword, page, size].join("|"),
    placeholder: (
      <ListPlaceholder
        nounObject="공구를"
        nounSubject="공구가"
        searchHint="공구명, 브랜드명, 인플루언서명, 공구번호로 찾습니다"
        isLoading={!query.isSuccess}
        isError={query.isError}
        keyword={keyword}
        isTask={tab === "task"}
        onRetry={() => query.refetch()}
        onClearKeyword={() => setParams({ keyword: "" })}
      />
    ),
  };

  return (
    <>
      <PageTitleBar title="공구 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="공구 검색"
          placeholder="공구명 · 브랜드명 · 인플루언서명 · 공구번호"
          onSearch={(value) => {
            if (value) markSearched();
            setParams({ keyword: value });
          }}
        />
      </PageTitleBar>

      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            value={tab}
            onChange={(value) => setParams({ tab: value })}
            tabs={[
              { value: "task", label: "처리할 일", count: counts.task },
              { value: "before", label: "시작 전", count: counts.before },
              { value: "selling", label: "판매 중", count: counts.selling },
              { value: "closed", label: "종료", count: counts.closed },
            ]}
          >
            <PanelSelect
              ariaLabel="정렬"
              value=""
              options={GROUP_BUY_SORT[tab]}
              onChange={() => undefined}
            />
            {hasSales ? (
              <PanelSelect
                ariaLabel="한 쪽에 보이는 개수"
                value={size}
                options={GROUP_BUY_SALES_SIZES}
                onChange={(value) => setParams({ size: value })}
              />
            ) : (
              <PanelSizeSelect
                value={size}
                onChange={(value) => setParams({ size: value })}
              />
            )}
          </PanelToolbar>
          {tab === "task" ? (
            <PanelTable
              {...table}
              columns={taskColumns(keyword)}
              rows={tasks.isSuccess ? taskRows : []}
              rowKey={(row) => row.item.groupBuyId}
            />
          ) : (
            <PanelTable
              {...table}
              columns={
                tab === "before"
                  ? beforeColumns(keyword)
                  : tab === "selling"
                    ? sellingColumns(keyword, details.map)
                    : closedColumns(keyword, details.map)
              }
              rows={query.isSuccess ? itemRows : NO_ITEMS}
              rowKey={(item) => item.groupBuyId}
            />
          )}
          <PanelPager
            page={page}
            totalPages={totalPages}
            onChange={(next) => setParams({ page: next })}
          />
        </PanelMain>
      </SplitPanel>
    </>
  );
}
