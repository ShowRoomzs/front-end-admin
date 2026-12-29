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
import {
  closedColumns,
  doneColumns,
  taskColumns,
  waitColumns,
} from "@/features/contract/constants/columns";
import {
  CONTRACT_DONE_SIZES,
  CONTRACT_DONE_SORT,
  CONTRACT_DUE_SORT,
  CONTRACT_LIST_DEFAULTS,
  CONTRACT_LIST_PATH,
  CONTRACT_SERVER_MAX_SIZE,
  type ContractListTab,
} from "@/features/contract/constants/params";
import {
  useGetAdminContractList,
  useGetAdminContractSummary,
} from "@/features/contract/hooks/useAdminContractQueries";
import {
  useContractDetails,
  useContractTasks,
  useWaitingContracts,
} from "@/features/contract/hooks/useContractTasks";
import type { AdminContractListItem } from "@/features/contract/types";
import { useOpenTabWithResults } from "@/features/contract/hooks/useOpenTabWithResults";
import { useLocation, useNavigate } from "react-router-dom";

const TAB_ORDER: Array<ContractListTab> = ["task", "wait", "done", "closed"];
const NO_ITEMS: Array<AdminContractListItem> = [];

/**
 * 계약 관리(시안 01) — 운영팀이 하는 일이 첫 탭이고, 줄을 누르면 상세가 열린다.
 * 처리할 일 · 기다리는 중은 모두 받아 여기서 기한순으로 세우고, 계약 성립 · 종료는 서버가 쪽을 나눈다.
 */
export default function ContractManagement() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { params, setParams } = useListUrlState(CONTRACT_LIST_DEFAULTS);
  const { tab, sort, keyword, page, size } = params;
  const isServerPaged = tab === "done" || tab === "closed";
  const serverSize = Math.min(size, CONTRACT_SERVER_MAX_SIZE);

  const summary = useGetAdminContractSummary();
  const tasks = useContractTasks(keyword);
  const waiting = useWaitingContracts(keyword, tasks.rows);
  const listParams = (target: "done" | "closed") => ({
    tab: target === "done" ? ("CONCLUDED" as const) : ("CLOSED" as const),
    queue: "" as const,
    keyword,
    sort: sort || ("CREATED_DESC" as const),
    page: tab === target ? page : 1,
    size: serverSize,
  });
  // 검색하면 숫자도 검색 결과로 바뀌므로 보지 않는 탭도 함께 묻는다
  const done = useGetAdminContractList(
    listParams("done"),
    tab === "done" || !!keyword
  );
  const closed = useGetAdminContractList(
    listParams("closed"),
    tab === "closed" || !!keyword
  );

  const tabCounts = summary.data?.tabCounts;
  const counts: Record<ContractListTab, number | undefined> = {
    task: keyword
      ? tasks.isSuccess
        ? tasks.rows.length
        : undefined
      : summary.data?.actionRequiredCount,
    wait:
      tasks.isSuccess && waiting.isSuccess ? waiting.rows.length : undefined,
    done: keyword ? done.data?.pageInfo.totalResults : tabCounts?.CONCLUDED,
    closed: keyword ? closed.data?.pageInfo.totalResults : tabCounts?.CLOSED,
  };

  const isCounted =
    tasks.isSuccess &&
    waiting.isSuccess &&
    done.isSuccess &&
    closed.isSuccess &&
    !done.isPlaceholderData &&
    !closed.isPlaceholderData;
  const markSearched = useOpenTabWithResults({
    tab,
    order: TAB_ORDER,
    counts,
    isCounted,
    onOpen: (next) => setParams({ tab: next, sort: "" }),
  });

  const start = (page - 1) * size;
  const taskRows = tasks.rows.slice(start, start + size);
  const waitRows = waiting.rows.slice(start, start + size);
  // 서명 수 · 문서 수를 채울 줄 — 지금 보이는 것만
  const details = useContractDetails(
    tab === "task"
      ? taskRows
          .filter((row) => !row.item.sanctionHold)
          .map((row) => row.item.contractId)
      : tab === "wait"
        ? waitRows
            .filter((row) => row.status === "SIGNING" && !row.sanctionHold)
            .map((row) => row.contractId)
        : []
  );

  const query = { task: tasks, wait: waiting, done, closed }[tab];
  const totalPages = isServerPaged
    ? ((tab === "done" ? done : closed).data?.pageInfo.totalPages ?? 1)
    : Math.ceil((tab === "task" ? tasks : waiting).rows.length / size);

  const open = (contractId: number) =>
    navigate(`${CONTRACT_LIST_PATH}/${contractId}`, {
      state: { listSearch: search } satisfies FromListState,
    });

  const table = {
    selectedKey: null,
    opensDetail: true,
    scrollKey: [tab, sort, keyword, page, size].join("|"),
    placeholder: (
      <ListPlaceholder
        nounObject="계약을"
        nounSubject="계약이"
        searchHint="공구명, 브랜드명, 인플루언서명, 계약번호로 찾습니다"
        isLoading={!query.isSuccess}
        isError={query.isError}
        keyword={keyword}
        isTask={tab === "task"}
        onRetry={() => query.refetch()}
        onClearKeyword={() => setParams({ keyword: "" })}
      />
    ),
  };
  const itemTable = {
    ...table,
    rowKey: (row: AdminContractListItem) => row.contractId,
    onSelect: open,
  };

  return (
    <>
      <PageTitleBar title="계약 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          ariaLabel="계약 검색"
          placeholder="공구명 · 브랜드명 · 인플루언서명 · 계약번호"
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
            onChange={(value) => setParams({ tab: value, sort: "" })}
            tabs={[
              { value: "task", label: "처리할 일", count: counts.task },
              { value: "wait", label: "기다리는 중", count: counts.wait },
              { value: "done", label: "계약 성립", count: counts.done },
              { value: "closed", label: "종료", count: counts.closed },
            ]}
          >
            {isServerPaged ? (
              <>
                <PanelSelect
                  ariaLabel="정렬"
                  value={sort}
                  options={CONTRACT_DONE_SORT}
                  onChange={(value) => setParams({ sort: value })}
                />
                <PanelSelect
                  ariaLabel="한 쪽에 보이는 개수"
                  value={serverSize}
                  options={CONTRACT_DONE_SIZES}
                  onChange={(value) => setParams({ size: value })}
                />
              </>
            ) : (
              <>
                <PanelSelect
                  ariaLabel="정렬"
                  value=""
                  options={CONTRACT_DUE_SORT}
                  onChange={() => undefined}
                />
                <PanelSizeSelect
                  value={size}
                  onChange={(value) => setParams({ size: value })}
                />
              </>
            )}
          </PanelToolbar>
          {tab === "task" ? (
            <PanelTable
              {...table}
              columns={taskColumns(keyword, details)}
              rows={tasks.isSuccess ? taskRows : []}
              rowKey={(row) => row.key}
              onSelect={(key) => {
                const row = tasks.rows.find((task) => task.key === key);
                if (row) open(row.item.contractId);
              }}
            />
          ) : tab === "wait" ? (
            <PanelTable
              {...itemTable}
              columns={waitColumns(keyword, details)}
              rows={waiting.isSuccess && tasks.isSuccess ? waitRows : NO_ITEMS}
            />
          ) : (
            <PanelTable
              {...itemTable}
              columns={(tab === "done" ? doneColumns : closedColumns)(keyword)}
              rows={(tab === "done" ? done : closed).data?.content ?? NO_ITEMS}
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
