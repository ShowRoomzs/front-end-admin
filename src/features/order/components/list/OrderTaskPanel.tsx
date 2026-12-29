import { DueText } from "@/common/components/Panel/DueText";
import {
  PanelEmpty,
  PanelPager,
  PanelTable,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import { ListPlaceholder } from "@/features/order/components/shared/ListPlaceholder";
import {
  taskLabel,
  taskRowPath,
  type OrderTaskRow,
} from "@/features/order/utils/tasks";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 48;
const GAP = 28;
/** 줄이 없을 때 안내 글이 들어갈 자리 */
const EMPTY_HEIGHT = 260;

const TASK_COLUMNS: Array<PanelColumn<OrderTaskRow>> = [
  {
    key: "task",
    header: "할 일",
    width: 150,
    render: ({ tasks }) => (
      <b className="font-semibold">{taskLabel(tasks[0])}</b>
    ),
  },
  {
    key: "number",
    header: "주문번호",
    width: 190,
    render: ({ tasks }) =>
      tasks.length > 1 ? `${tasks.length}건` : tasks[0].targetNumber,
  },
  {
    key: "recipient",
    header: "받는 사람",
    width: 100,
    render: ({ tasks, first }) =>
      tasks.length > 1 ? "" : first?.order.recipientName,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 150,
    render: ({ tasks }) => tasks[0].brandName,
  },
  { key: "groupBuy", header: "공구", render: (row) => row.groupBuyTitle },
  {
    key: "due",
    header: "기한",
    width: 130,
    render: ({ tasks }) => <DueText dueAt={tasks[0].dueAt} unit="business" />,
  },
];

interface ShippingProgress {
  groupBuyId: number;
  title: string;
  brandName: string;
  closedOn: string;
  dueAt: string;
  shippedCount: number;
  totalCount: number;
}

/** 서버에 공구별 발송 집계가 없다(AH-19) — 개발에서만 모양을 보고, 배포본은 「준비 중」 */
const PROGRESS_SAMPLE: Array<ShippingProgress> | null = import.meta.env.DEV
  ? [
      {
        groupBuyId: 1,
        title: "톤업 선크림 공구",
        brandName: "데일리랩",
        closedOn: "오늘",
        dueAt: "2099-09-23T14:59:59Z",
        shippedCount: 0,
        totalCount: 92,
      },
      {
        groupBuyId: 2,
        title: "글로우 크림 앵콜 공구",
        brandName: "글로우랩",
        closedOn: "09.20",
        dueAt: "2099-09-23T14:59:59Z",
        shippedCount: 194,
        totalCount: 208,
      },
    ]
  : null;

const PROGRESS_COLUMNS: Array<PanelColumn<ShippingProgress>> = [
  {
    key: "title",
    header: "공구",
    render: (row) => <b className="font-semibold">{row.title}</b>,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 150,
    render: (row) => row.brandName,
  },
  {
    key: "closed",
    header: "공구 종료",
    width: 130,
    render: (row) => row.closedOn,
  },
  {
    key: "due",
    header: "발송 기한",
    width: 130,
    render: (row) => <DueText dueAt={row.dueAt} unit="business" />,
  },
  {
    key: "shipped",
    header: "보낸 주문",
    width: 150,
    align: "right",
    render: (row) =>
      `${row.shippedCount.toLocaleString()} / ${row.totalCount.toLocaleString()}`,
  },
  {
    key: "left",
    header: "남은 주문",
    width: 150,
    align: "right",
    render: (row) => (row.totalCount - row.shippedCount).toLocaleString(),
  },
];

function ShippingProgressSection() {
  return (
    <section className="flex min-h-[180px] flex-1 flex-col border-t border-sz-n-200">
      <h2 className="flex h-[46px] shrink-0 items-center gap-2 border-b border-sz-n-200 px-5 text-[14px] font-semibold">
        공구별 발송 현황
        {PROGRESS_SAMPLE && (
          <span className="tabular-nums text-sz-n-600">
            {PROGRESS_SAMPLE.length}
          </span>
        )}
      </h2>
      <PanelTable
        columns={PROGRESS_COLUMNS}
        rows={PROGRESS_SAMPLE ?? []}
        rowKey={(row) => row.groupBuyId}
        selectedKey={null}
        opensDetail
        onSelect={() => undefined}
        placeholder={<PanelEmpty>준비 중입니다</PanelEmpty>}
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
