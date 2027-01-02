import { DueText } from "@/common/components/Panel/DueText";
import {
  PanelPager,
  PanelTable,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import { ListPlaceholder } from "@/features/order/components/shared/ListPlaceholder";
import {
  groupBuyPath,
  ORDER_LIST_PATH,
} from "@/features/order/constants/params";
import {
  useGetGroupBuyEnds,
  useGetGroupBuyShipping,
  useGetOrderBrandOptions,
} from "@/features/order/hooks/useOrderQueries";
import type { GroupBuyShipping, OrderTodo } from "@/features/order/types";
import { formatMonthDay, formatNumber } from "@/features/order/utils/format";
import { taskRowPath, type OrderTaskRow } from "@/features/order/utils/tasks";
import { LastMemo } from "@/features/recordMemo/components/LastMemo";
import { mergeMemos } from "@/features/recordMemo/utils/mergeMemos";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 48;
const GAP = 28;
/** 줄이 없을 때 안내 글이 들어갈 자리 */
const EMPTY_HEIGHT = 260;

const memoOf = (task: OrderTodo) => task.lastMemo ?? [];

const TASK_COLUMNS: Array<PanelColumn<OrderTaskRow>> = [
  {
    key: "task",
    header: "할 일",
    width: 124,
    render: ({ tasks }) => (
      <b className="font-semibold">{tasks[0].kindLabel}</b>
    ),
  },
  {
    key: "number",
    header: "주문번호",
    width: 146,
    render: ({ tasks }) =>
      tasks.length > 1 ? `${tasks.length}건` : tasks[0].orderNumber,
  },
  {
    key: "recipient",
    header: "받는 사람",
    width: 84,
    render: ({ tasks }) => (tasks.length > 1 ? "" : tasks[0].recipientName),
  },
  {
    key: "brand",
    header: "브랜드",
    width: 100,
    render: ({ tasks }) => tasks[0].brandName,
  },
  {
    key: "groupBuy",
    header: "공구",
    width: 184,
    render: ({ tasks }) => tasks[0].groupBuyTitle ?? "—",
  },
  {
    key: "due",
    header: "기한",
    width: 100,
    render: ({ tasks }) => <DueText dueAt={tasks[0].dueAt} unit="business" />,
  },
  {
    key: "memo",
    header: "마지막 메모",
    render: ({ tasks }) => (
      <LastMemo memo={mergeMemos(tasks.flatMap(memoOf))[0] ?? null} />
    ),
  },
];

interface ProgressRow extends GroupBuyShipping {
  /** 공구가 끝나는(끝난) 시각 */
  endAt: string | undefined;
}

const endText = (endAt: string | undefined) => {
  if (!endAt) return "—";
  const date = formatMonthDay(endAt);
  return date === dayjs().format("MM.DD") ? "오늘" : date;
};

const PROGRESS_COLUMNS: Array<PanelColumn<ProgressRow>> = [
  {
    key: "title",
    header: "공구",
    render: (row) => <b className="font-semibold">{row.groupBuyTitle}</b>,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 150,
    render: (row) => row.brandName,
  },
  {
    key: "end",
    header: "공구 종료",
    width: 138,
    render: (row) => endText(row.endAt),
  },
  {
    key: "due",
    header: "발송 기한",
    width: 130,
    render: (row) => <DueText dueAt={row.shipDueAt} unit="business" />,
  },
  {
    key: "shipped",
    header: "보낸 주문",
    width: 150,
    align: "right",
    render: (row) =>
      `${formatNumber(row.shippedCount)} / ${formatNumber(row.shippedCount + row.remainingCount)}`,
  },
  {
    key: "left",
    header: "남은 주문",
    width: 150,
    align: "right",
    render: (row) => formatNumber(row.remainingCount),
  },
];

/** 공구별 발송 현황 — 줄을 누르면 그 공구의 주문을 전체 기간에서 연다 */
function ShippingProgressSection() {
  const navigate = useNavigate();
  const { data, isError, isPending, refetch } = useGetGroupBuyShipping();
  const { data: ends } = useGetGroupBuyEnds();
  const { data: brands } = useGetOrderBrandOptions(true);
  const rows = (data ?? []).map((row) => ({
    ...row,
    endAt: ends?.get(row.groupBuyId),
  }));

  const openOrders = (row: GroupBuyShipping) => {
    // 주문 목록의 공구 조건은 브랜드에 딸려 있는데 이 응답에는 브랜드 이름만 있다
    const brand = brands?.find((item) => item.name === row.brandName);
    if (!brand) return navigate(groupBuyPath(row.groupBuyId));
    const search = new URLSearchParams({
      tab: "ALL",
      period: "ALL",
      marketId: brand.id,
      groupBuyId: String(row.groupBuyId),
    });
    navigate(`${ORDER_LIST_PATH}?${search}`);
  };
  return (
    <section className="flex min-h-[180px] flex-1 flex-col border-t border-sz-n-200">
      <h2 className="flex h-[46px] shrink-0 items-center gap-2 border-b border-sz-n-200 px-5 text-[14px] font-semibold">
        공구별 발송 현황
        {data && (
          <span className="tabular-nums text-sz-n-600">{data.length}</span>
        )}
      </h2>
      <PanelTable
        columns={PROGRESS_COLUMNS}
        rows={rows}
        rowKey={(row) => row.groupBuyId}
        selectedKey={null}
        opensDetail
        onSelect={(groupBuyId) => {
          const row = data?.find((item) => item.groupBuyId === groupBuyId);
          if (row) openOrders(row);
        }}
        placeholder={
          <ListPlaceholder
            isError={isError}
            isPending={isPending}
            onRetry={refetch}
            emptyTitle="보낼 주문이 남은 공구가 없습니다"
          />
        }
        scrollKey=""
      />
    </section>
  );
}

/** 첫 화면 — 처리할 일과 그 아래 공구별 발송 현황 */
export function OrderTaskPanel(props: {
  /** 이 쪽에 보일 줄 */
  rows: Array<OrderTaskRow>;
  scrollKey: string;
  query: { isError: boolean; isPending: boolean; refetch: () => unknown };
  page: number;
  totalPages: number;
  onChangePage: (page: number) => void;
  /** 조건을 고른 채로 왔을 때의 조건 줄 */
  filters: ReactNode;
}) {
  const { rows, scrollKey, query, page, totalPages, onChangePage, filters } =
    props;
  const navigate = useNavigate();
  const { search } = useLocation();
  const height =
    rows.length > 0
      ? HEADER_HEIGHT + rows.length * ROW_HEIGHT + GAP
      : EMPTY_HEIGHT;

  return (
    <>
      {filters}
      <div
        className="flex min-h-[132px] flex-col"
        style={{ flex: `0 1 ${height}px` }}
      >
        <PanelTable
          columns={TASK_COLUMNS}
          rows={query.isError ? [] : rows}
          rowKey={(row) => row.key}
          selectedKey={null}
          opensDetail
          onSelect={(key) => {
            const row = rows.find((item) => item.key === key);
            if (!row) return;
            navigate(taskRowPath(row), { state: { listSearch: search } });
          }}
          placeholder={
            <ListPlaceholder
              isError={query.isError}
              isPending={query.isPending}
              onRetry={query.refetch}
              emptyTitle="처리할 일이 없습니다"
            />
          }
          scrollKey={scrollKey}
        />
      </div>
      <PanelPager page={page} totalPages={totalPages} onChange={onChangePage} />
      <ShippingProgressSection />
    </>
  );
}
