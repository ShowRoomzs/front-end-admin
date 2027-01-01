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
import { contractColumns } from "@/features/contract/constants/columns";
import {
  CONTRACT_DONE_SORT,
  CONTRACT_DUE_SORT,
  CONTRACT_LIST_DEFAULTS,
  CONTRACT_LIST_PATH,
} from "@/features/contract/constants/params";
import { useGetAdminContractBoard } from "@/features/contract/hooks/useAdminContractQueries";
import { useOpenTabWithResults } from "@/features/contract/hooks/useOpenTabWithResults";
import type { AdminContractBoardGroup } from "@/features/contract/types";
import { useLocation, useNavigate } from "react-router-dom";

const TAB_ORDER: Array<AdminContractBoardGroup> = [
  "TODO",
  "WAITING",
  "CONCLUDED",
  "CLOSED",
];

/** 계약 관리(시안 01) — 운영팀이 하는 일이 첫 탭이고, 줄을 누르면 상세가 열린다 */
export default function ContractManagement() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { params, setParams } = useListUrlState(CONTRACT_LIST_DEFAULTS);
  const { tab, sort, keyword, page, size } = params;
  const hasDoneSort = tab === "CONCLUDED" || tab === "CLOSED";

  const board = useGetAdminContractBoard({
    group: tab,
    keyword,
    sort,
    page,
    size,
  });
  const { data } = board;
  // 묶음을 바꾸는 동안 앞 묶음의 줄을 새 표의 열에 그리지 않는다
  const rows = data?.group === tab ? data.rows : undefined;
  const counts: Record<AdminContractBoardGroup, number | undefined> = {
    TODO: data?.counts.todo,
    WAITING: data?.counts.waiting,
    CONCLUDED: data?.counts.concluded,
    CLOSED: data?.counts.closed,
  };
  // 보일 줄이 없으면 정렬 · 개수를 고를 것도 없다
  const isBlank = board.isError || rows?.content.length === 0;
  const openTab = (next: AdminContractBoardGroup) =>
    setParams({ tab: next, sort: CONTRACT_LIST_DEFAULTS.sort });
  const markSearched = useOpenTabWithResults({
    tab,
    order: TAB_ORDER,
    counts,
    isCounted: board.isSuccess && !board.isPlaceholderData,
    onOpen: openTab,
  });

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
            onChange={openTab}
            tabs={[
              { value: "TODO", label: "처리할 일", count: counts.TODO },
              { value: "WAITING", label: "기다리는 중", count: counts.WAITING },
              {
                value: "CONCLUDED",
                label: "계약 성립",
                count: counts.CONCLUDED,
              },
              { value: "CLOSED", label: "종료", count: counts.CLOSED },
            ]}
          >
            {isBlank ? null : hasDoneSort ? (
              <PanelSelect
                ariaLabel="정렬"
                value={sort}
                options={CONTRACT_DONE_SORT}
                onChange={(value) => setParams({ sort: value })}
              />
            ) : (
              <PanelSelect
                ariaLabel="정렬"
                value=""
                options={CONTRACT_DUE_SORT}
                onChange={() => undefined}
              />
            )}
            {!isBlank && (
              <PanelSizeSelect
                value={size}
                onChange={(value) => setParams({ size: value })}
              />
            )}
          </PanelToolbar>
          <PanelTable
            selectedKey={null}
            opensDetail
            scrollKey={[tab, sort, keyword, page, size].join("|")}
            columns={contractColumns(tab, keyword)}
            rows={rows?.content ?? []}
            rowKey={(row) => row.contractId}
            onSelect={(contractId) =>
              navigate(`${CONTRACT_LIST_PATH}/${contractId}`, {
                state: { listSearch: search } satisfies FromListState,
              })
            }
            placeholder={
              <ListPlaceholder
                nounObject="계약을"
                nounSubject="계약이"
                searchHint="공구명, 브랜드명, 인플루언서명, 계약번호로 찾습니다"
                isLoading={!rows && !board.isError}
                isError={board.isError}
                keyword={keyword}
                isTask={tab === "TODO"}
                onRetry={() => board.refetch()}
                onClearKeyword={() => setParams({ keyword: "" })}
              />
            }
          />
          <PanelPager
            page={page}
            totalPages={rows?.pageInfo.totalPages ?? 1}
            onChange={(next) => setParams({ page: next })}
          />
        </PanelMain>
      </SplitPanel>
    </>
  );
}
