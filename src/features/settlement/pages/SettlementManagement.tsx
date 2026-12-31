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
  PanelToolbar,
} from "@/common/components/Panel/PanelToolbar";
import { LINK_CLASS, PANEL_BTN } from "@/common/components/Panel/panelStyle";
import { PanelMain, SplitPanel } from "@/common/components/Panel/SplitPanel";
import { useBusinessHolidays, useFormatDue } from "@/common/hooks/useDue";
import { useListUrlState } from "@/common/hooks/useListUrlState";
import toast from "@/common/lib/toast";
import { ResultBar } from "@/features/settlement/components/list/Cells";
import {
  PAYABLE_COLUMNS,
  paidColumns,
  REFUND_COLUMNS,
  searchColumns,
  todoColumns,
} from "@/features/settlement/components/list/columns";
import {
  PAGE_SIZE,
  SETTLEMENT_LIST_DEFAULTS,
  SETTLEMENT_LIST_PATH,
  toSettlementView,
  type SettlementView,
} from "@/features/settlement/constants/params";
import {
  useSettlementBoard,
  useSettlementSearch,
  useTodoDetails,
} from "@/features/settlement/hooks/useSettlementBoard";
import type { SettlementListItem } from "@/features/settlement/types";
import {
  buildPaid,
  buildPayables,
  buildRefunds,
  buildTodos,
  claimKey,
  isClaimable,
  paidMonth,
  payableGroupSum,
  todoAmount,
  type SettlementBoard,
  type SettlementTodo,
} from "@/features/settlement/utils/board";
import { won } from "@/features/settlement/utils/format";
import { useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const EMPTY_BOARD: SettlementBoard = {
  settlements: [],
  evidence: [],
  clawbacks: [],
  overdueReceipts: [],
  undeliveredAmount: 0,
  isTruncated: false,
};

const EMPTY_TEXT: Record<SettlementView, string> = {
  TODO: "처리할 일이 없습니다",
  PAYABLE: "지급할 정산이 없습니다",
  PAID: "지급한 정산이 없습니다",
  REFUND: "지급 뒤 환불이 없습니다",
};

/** 금액순은 줄마다 상세를 불러야 한다(목록에 금액이 없음 · AI-26) — 할 일이 이보다 많으면 고를 수 없다 */
const AMOUNT_SORT_LIMIT = 60;

const sortOptions = (todoCount: number) => [
  { value: "DUE", label: "기한 가까운 순" },
  todoCount > AMOUNT_SORT_LIMIT
    ? {
        value: "AMOUNT",
        label: `금액 큰 순 · ${AMOUNT_SORT_LIMIT}건까지`,
        disabled: true,
      }
    : { value: "AMOUNT", label: "금액 큰 순" },
];

/** 이름만 있는 필터 선택지 — 가나다순 */
function nameOptions(allLabel: string, names: Array<string | null>) {
  const unique = [...new Set(names.filter((name) => name !== null))];
  return [
    { value: "", label: allLabel },
    ...unique
      .sort((a, b) => a.localeCompare(b, "ko"))
      .map((name) => ({ value: name, label: name })),
  ];
}

const sumOf = (
  rows: Array<SettlementListItem>,
  key: "brandPayoutAmount" | "creatorPayoutAmount" | "confirmedSalesAmount"
) => won(rows.reduce((sum, row) => sum + row[key], 0));

/**
 * `/settlement/group-buy` — 정산 관리 목록(ui-admin-07a A1 · A2). 처리할 일 · 지급할 정산 · 지급 내역 ·
 * 지급 뒤 환불 네 목록 가운데 하나만 보인다. 줄을 누르면 상세로 간다.
 */
export default function SettlementManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { params, setParams } = useListUrlState(SETTLEMENT_LIST_DEFAULTS);
  const { keyword, brand, creator, month, marketId, creatorId } = params;
  const view = toSettlementView(params.tab);
  const isReceiptOnly =
    params.receipt === "Y" || params.tab === "CASH_RECEIPT_OVERDUE";
  const isParty = Boolean(marketId || creatorId);
  const isSearching = Boolean(keyword) || isParty;

  const query = useSettlementBoard();
  const search = useSettlementSearch({ keyword, marketId, creatorId });
  const formatDue = useFormatDue();
  const holidays = useBusinessHolidays();
  const board = query.data ?? EMPTY_BOARD;

  const all = useMemo(
    () => ({
      todos: buildTodos(board, holidays),
      payables: buildPayables(board),
      paid: buildPaid(board),
      refunds: buildRefunds(board),
    }),
    [board, holidays]
  );

  // 브랜드로 좁히면 위의 숫자도 함께 바뀐다
  const inBrand = (name: string | null) => !brand || name === brand;
  const brandTodos = all.todos.filter((todo) => inBrand(todo.brandName));
  const payables = all.payables.filter(({ row }) => inBrand(row.brandName));
  const refunds = all.refunds.filter((row) => inBrand(row.brandName));
  const overdue = new Map(
    board.overdueReceipts.map((row) => [row.settlementId, row])
  );
  const paidInBrand = all.paid.filter(
    (row) =>
      inBrand(row.brandName) &&
      (!creator || row.showroomName === creator) &&
      (!month || paidMonth(row) === month)
  );
  const receiptRows = paidInBrand.filter((row) =>
    overdue.has(row.settlementId)
  );
  const paid = isReceiptOnly ? receiptRows : paidInBrand;

  // 금액순은 줄마다 금액을 알아야 해서 전부, 기한순은 보이는 쪽만 상세를 읽는다
  const pageSlice = <T,>(rows: Array<T>) =>
    rows.slice((params.page - 1) * PAGE_SIZE, params.page * PAGE_SIZE);
  const isTodoOpen = view === "TODO" && !isSearching;
  const byAmount =
    params.sort === "AMOUNT" && brandTodos.length <= AMOUNT_SORT_LIMIT;
  const details = useTodoDetails(
    isTodoOpen
      ? (byAmount ? brandTodos : pageSlice(brandTodos)).map(
          (todo) => todo.settlementId
        )
      : []
  );
  const amountOf = (todo: SettlementTodo) =>
    Math.abs(todoAmount(todo, details.get(todo.settlementId)) ?? 0);
  const todos = byAmount
    ? [...brandTodos].sort((a, b) => amountOf(b) - amountOf(a))
    : brandTodos;

  const isTodoUrgent = brandTodos.some(
    (todo) =>
      todo.kind === "RESEND" ||
      (todo.dueAt !== null &&
        formatDue(todo.dueAt, todo.dueUnit).tone === "over")
  );
  const isReady = query.isSuccess;
  const tabs = [
    {
      value: "TODO" as const,
      label: "처리할 일",
      count: isReady ? brandTodos.length : undefined,
      isUrgent: isTodoUrgent,
    },
    {
      value: "PAYABLE" as const,
      label: "지급할 정산",
      count: isReady ? payables.length : undefined,
    },
    {
      value: "PAID" as const,
      label: "지급 내역",
      count: isReady ? paid.length : undefined,
    },
    {
      value: "REFUND" as const,
      label: "지급 뒤 환불",
      count: isReady ? refunds.length : undefined,
    },
  ];

  const openDetail = useCallback(
    (settlementId: number, todoKey?: string) =>
      navigate(
        `${SETTLEMENT_LIST_PATH}/${settlementId}${todoKey ? `?todo=${encodeURIComponent(todoKey)}` : ""}`,
        { state: { listSearch: location.search } }
      ),
    [navigate, location.search]
  );

  const handleSearch = (value: string) => {
    if (value.length === 1) {
      toast.info("두 글자부터 찾을 수 있습니다.");
      return;
    }
    // 정산번호를 끝까지 넣었으면 바로 상세를 연다
    const exact = board.settlements.find(
      (row) => row.settlementNumber === value.toUpperCase()
    );
    if (exact) {
      openDetail(exact.settlementId);
      return;
    }
    setParams({ keyword: value, marketId: "", creatorId: "" });
  };

  const clearSearch = () =>
    setParams({ keyword: "", marketId: "", creatorId: "" });

  const renderTable = (): ReactNode => {
    if (isSearching) return renderSearch();
    if (query.isError) return <LoadError onRetry={() => query.refetch()} />;
    const placeholder = query.isPending ? (
      <PanelEmpty>불러오는 중…</PanelEmpty>
    ) : (
      <PanelEmpty title={EMPTY_TEXT[view]} />
    );
    const scrollKey = JSON.stringify(params);
    if (view === "TODO") {
      const rows = pageSlice(todos);
      return (
        <>
          <PanelTable
            columns={todoColumns(details)}
            rows={rows}
            rowKey={(todo) => rows.indexOf(todo)}
            selectedKey={null}
            opensDetail
            onSelect={(index) =>
              openDetail(rows[index].settlementId, rows[index].key)
            }
            placeholder={placeholder}
            scrollKey={scrollKey}
          />
          {renderPager(todos.length)}
        </>
      );
    }
    if (view === "PAYABLE") {
      return (
        <>
          <PanelTable
            columns={PAYABLE_COLUMNS}
            rows={pageSlice(payables)}
            rowKey={({ row }) => row.settlementId}
            selectedKey={null}
            opensDetail
            onSelect={(id) => openDetail(id)}
            placeholder={placeholder}
            scrollKey={scrollKey}
            groupOf={(item) => {
              // 쪽이 나뉘어도 합계는 그 묶음 전체다
              const sum = payableGroupSum(
                payables.filter((other) => other.groupKey === item.groupKey),
                brand ? null : board.undeliveredAmount
              );
              return {
                key: item.groupKey,
                label: (
                  <>
                    <b className="mr-3.5 text-[13px]">{item.groupTitle}</b>
                    {sum && (
                      <>
                        {sum.label} <b>{sum.amount}</b>
                      </>
                    )}
                  </>
                ),
              };
            }}
          />
          {renderPager(payables.length)}
        </>
      );
    }
    if (view === "PAID") {
      return (
        <>
          <PanelTable
            columns={paidColumns(isReceiptOnly ? overdue : null)}
            rows={pageSlice(paid)}
            rowKey={(row) => row.settlementId}
            selectedKey={null}
            opensDetail
            onSelect={(id) => openDetail(id)}
            placeholder={placeholder}
            scrollKey={scrollKey}
            footer={{
              paidAt: "합계",
              brandAmount: sumOf(paid, "brandPayoutAmount"),
              creatorAmount: sumOf(paid, "creatorPayoutAmount"),
              sales: sumOf(paid, "confirmedSalesAmount"),
            }}
          />
          {renderPager(paid.length)}
        </>
      );
    }
    const rows = pageSlice(refunds);
    return (
      <>
        <PanelTable
          columns={REFUND_COLUMNS}
          rows={rows}
          rowKey={(row) => rows.indexOf(row)}
          selectedKey={null}
          opensDetail
          onSelect={(index) =>
            openDetail(
              rows[index].originSettlementId,
              isClaimable(rows[index])
                ? claimKey(rows[index].clawbackNumber)
                : undefined
            )
          }
          placeholder={placeholder}
          scrollKey={scrollKey}
        />
        {renderPager(refunds.length)}
      </>
    );
  };

  const renderPager = (total: number) => (
    <PanelPager
      page={params.page}
      totalPages={Math.ceil(total / PAGE_SIZE)}
      onChange={(page) => setParams({ page })}
    />
  );

  const renderSearch = () => {
    if (search.isError) return <LoadError onRetry={() => search.refetch()} />;
    if (!search.data || search.isPlaceholderData)
      return <PanelEmpty>불러오는 중…</PanelEmpty>;
    // 차감번호 · 환불한 주문으로 찾은 것은 그 환불이 난 정산을 보인다
    const found = new Map(
      search.data.settlements.map((row) => [row.settlementId, row])
    );
    const origins = new Set(
      search.data.clawbacks.map((row) => row.originSettlementId)
    );
    board.settlements
      .filter((row) => origins.has(row.settlementId))
      .forEach((row) => found.set(row.settlementId, row));
    const rows = [...found.values()];
    const partyName = marketId ? rows[0]?.brandName : rows[0]?.showroomName;
    const clearLabel = isParty ? "조건 지우기" : "검색 지우기";
    if (rows.length === 0) {
      return (
        <PanelEmpty
          title={
            isParty
              ? "이 회원의 정산이 없습니다"
              : `「${keyword}」에 맞는 정산이 없습니다`
          }
          action={
            <button type="button" className={PANEL_BTN} onClick={clearSearch}>
              {clearLabel}
            </button>
          }
        >
          {!isParty &&
            "정산번호, 공구 · 브랜드 · 인플루언서 이름, 차감번호로 찾습니다"}
        </PanelEmpty>
      );
    }
    return (
      <>
        <ResultBar
          title={
            isParty
              ? `${partyName}의 정산 ${rows.length}건`
              : `「${keyword}」 검색 결과 ${rows.length}건`
          }
          note="전체 기간에서 찾았습니다"
          clearLabel={clearLabel}
          onClear={clearSearch}
        />
        <PanelTable
          columns={searchColumns(keyword)}
          rows={pageSlice(rows)}
          rowKey={(row) => row.settlementId}
          selectedKey={null}
          opensDetail
          onSelect={(id) => openDetail(id)}
          placeholder={null}
          scrollKey={`${keyword}-${params.page}`}
        />
        {renderPager(rows.length)}
      </>
    );
  };

  const brandSelect = (
    <PanelSelect
      ariaLabel="브랜드"
      value={brand}
      options={nameOptions("브랜드 전체", [
        ...all.todos.map((todo) => todo.brandName),
        ...board.settlements.map((row) => row.brandName),
        ...all.refunds.map((row) => row.brandName),
      ])}
      onChange={(value) => setParams({ brand: value })}
    />
  );
  const hasPaidFilter = Boolean(brand || creator || month || isReceiptOnly);

  return (
    <>
      <PageTitleBar title="정산 관리">
        <PanelSearch
          key={keyword}
          keyword={keyword}
          placeholder="정산번호 · 공구 · 브랜드 · 인플루언서 · 차감번호"
          ariaLabel="정산 검색"
          onSearch={handleSearch}
        />
      </PageTitleBar>
      <SplitPanel layout="single">
        <PanelMain>
          <PanelToolbar
            tabs={tabs}
            // 검색 중에는 네 목록 가운데 고른 것이 없다
            value={isSearching ? ("" as SettlementView) : view}
            onChange={(tab) =>
              setParams({
                ...SETTLEMENT_LIST_DEFAULTS,
                tab,
                brand,
              })
            }
          >
            {isReady && !isSearching && (
              <>
                {view === "PAID" && hasPaidFilter && (
                  <button
                    type="button"
                    className={`${LINK_CLASS} mr-2 text-[12px]`}
                    onClick={() =>
                      setParams({ ...SETTLEMENT_LIST_DEFAULTS, tab: "PAID" })
                    }
                  >
                    조건 지우기
                  </button>
                )}
                {view === "PAID" && (
                  <PanelSelect
                    ariaLabel="지급한 달"
                    value={month}
                    options={[
                      { value: "", label: "지급한 달 전체" },
                      ...[...new Set(all.paid.map(paidMonth))]
                        .filter(Boolean)
                        .map((value) => ({
                          value,
                          label: value.replace("-", "."),
                        })),
                    ]}
                    onChange={(value) => setParams({ month: value })}
                  />
                )}
                {brandSelect}
                {view === "PAID" && (
                  <>
                    <PanelSelect
                      ariaLabel="인플루언서"
                      value={creator}
                      options={nameOptions(
                        "인플루언서 전체",
                        all.paid.map((row) => row.showroomName)
                      )}
                      onChange={(value) => setParams({ creator: value })}
                    />
                    <PanelSelect
                      ariaLabel="현금영수증"
                      value={isReceiptOnly ? "Y" : ""}
                      options={[
                        { value: "", label: "현금영수증 전체" },
                        {
                          value: "Y",
                          label: `현금영수증 미제출 ${receiptRows.length}건`,
                        },
                      ]}
                      onChange={(value) =>
                        setParams({ tab: "PAID", receipt: value })
                      }
                    />
                  </>
                )}
                {view === "TODO" && (
                  <PanelSelect
                    ariaLabel="정렬"
                    value={params.sort}
                    options={sortOptions(brandTodos.length)}
                    onChange={(value) => setParams({ sort: value })}
                  />
                )}
              </>
            )}
          </PanelToolbar>
          {renderTable()}
          {board.isTruncated && !isSearching && view !== "TODO" && (
            <p className="shrink-0 border-t border-sz-n-200 px-5 py-2.5 text-[12px] text-sz-n-600">
              최근 정산 {board.settlements.length.toLocaleString()}건까지
              보입니다. 더 오래된 정산은 검색으로 찾아 주세요.
            </p>
          )}
        </PanelMain>
      </SplitPanel>
    </>
  );
}

function LoadError(props: { onRetry: () => void }) {
  return (
    <PanelEmpty
      title="목록을 불러오지 못했습니다"
      action={
        <button type="button" className={PANEL_BTN} onClick={props.onRetry}>
          다시 불러오기
        </button>
      }
    >
      잠시 뒤 다시 시도해 주세요
    </PanelEmpty>
  );
}
