import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_OVER, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { Mark } from "@/features/settlement/components/list/Cells";
import { STATUS_TEXT } from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  SettlementDetail,
  SettlementListItem,
} from "@/features/settlement/types";
import {
  clawbackNext,
  clawbackText,
  todoAmount,
  todoText,
  type PayableRow,
  type SettlementTodo,
} from "@/features/settlement/utils/board";
import { kst, md, signed, won } from "@/features/settlement/utils/format";

/* 표 네 개와 검색 결과의 열(시안 A1 ~ A2). 폭을 비운 열이 남는 자리를 모두 쓴다 */

function amountText(value: number | null) {
  if (value === null) return <span className="text-sz-n-500">—</span>;
  return value < 0 ? signed(value) : won(value);
}

export function todoColumns(
  details: Map<number, SettlementDetail>
): Array<PanelColumn<SettlementTodo>> {
  return [
    {
      key: "kind",
      header: "할 일",
      width: 170,
      render: (todo) => (
        <b className="font-semibold">
          {todoText(todo, details.get(todo.settlementId))}
        </b>
      ),
    },
    {
      key: "number",
      header: "정산번호",
      width: 130,
      render: (todo) => todo.settlementNumber,
    },
    {
      key: "title",
      header: "공구",
      render: (todo) => <Mark text={todo.groupBuyTitle} />,
    },
    {
      key: "brand",
      header: "브랜드",
      width: 140,
      render: (todo) => <Mark text={todo.brandName} />,
    },
    {
      key: "creator",
      header: "인플루언서",
      width: 140,
      render: (todo) => <Mark text={todo.showroomName} />,
    },
    {
      key: "amount",
      header: "금액",
      width: 120,
      align: "right",
      render: (todo) =>
        amountText(todoAmount(todo, details.get(todo.settlementId))),
    },
    {
      key: "due",
      header: <span className="pl-5">기한</span>,
      width: 150,
      render: (todo) => (
        <span className="pl-5">
          {todo.dueAt ? (
            <DueText dueAt={todo.dueAt} unit={todo.dueUnit} />
          ) : (
            "—"
          )}
        </span>
      ),
    },
  ];
}

export const PAYABLE_COLUMNS: Array<PanelColumn<PayableRow>> = [
  {
    key: "status",
    header: "지금",
    width: 124,
    render: ({ row, text }) =>
      row.status === "PAYOUT_FAILED" ? (
        <span className={TEXT_OVER}>{text}</span>
      ) : (
        text
      ),
  },
  {
    key: "number",
    header: "정산번호",
    width: 124,
    render: ({ row }) => row.settlementNumber,
  },
  {
    key: "title",
    header: "공구",
    render: ({ row }) => <Mark text={row.groupBuyTitle} />,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 114,
    render: ({ row }) => <Mark text={row.brandName} />,
  },
  {
    key: "brandAmount",
    header: "브랜드에게",
    width: 114,
    align: "right",
    render: ({ row }) => won(row.brandPayoutAmount),
  },
  {
    key: "creator",
    header: <span className="pl-5">인플루언서</span>,
    width: 128,
    render: ({ row }) => (
      <span className="pl-5">
        <Mark text={row.showroomName} />
      </span>
    ),
  },
  {
    key: "creatorAmount",
    header: "인플루언서에게",
    width: 114,
    align: "right",
    render: ({ row }) => won(row.creatorPayoutAmount),
  },
  {
    key: "next",
    header: <span className="pl-5">다음에 일어날 일</span>,
    width: 280,
    render: ({ row, next }) => (
      <span className="pl-5" title={next}>
        {row.status === "ADJUSTING" && isToday(row.scheduleAt) ? (
          <b className="font-semibold text-sz-warning-text">{next}</b>
        ) : (
          next
        )}
      </span>
    ),
  },
];

function isToday(at: string | null) {
  return !!at && kst(at).isSame(kst(new Date().toISOString()), "day");
}

/** 현금영수증 미제출만 볼 때는 확정 거래액 대신 제출 기한을 보인다 */
export function paidColumns(
  overdue: Map<number, CashReceiptOverdueItem> | null
): Array<PanelColumn<SettlementListItem>> {
  return [
    {
      key: "paidAt",
      header: "지급일",
      width: 76,
      render: (row) => md(row.scheduleAt),
    },
    {
      key: "number",
      header: "정산번호",
      width: 130,
      render: (row) => row.settlementNumber,
    },
    {
      key: "title",
      header: "공구",
      render: (row) => <Mark text={row.groupBuyTitle} />,
    },
    {
      key: "brand",
      header: "브랜드",
      width: 130,
      render: (row) => <Mark text={row.brandName} />,
    },
    {
      key: "brandAmount",
      header: "브랜드에게",
      width: 130,
      align: "right",
      render: (row) => won(row.brandPayoutAmount),
    },
    {
      key: "creator",
      header: <span className="pl-5">인플루언서</span>,
      width: 150,
      render: (row) => (
        <span className="pl-5">
          <Mark text={row.showroomName} />
        </span>
      ),
    },
    {
      key: "creatorAmount",
      header: "인플루언서에게",
      width: 130,
      align: "right",
      render: (row) => won(row.creatorPayoutAmount),
    },
    overdue
      ? {
          key: "receipt",
          header: "현금영수증 제출 기한",
          width: 150,
          align: "right" as const,
          render: (row) => (
            <DueText dueAt={overdue.get(row.settlementId)?.submitDueDate} />
          ),
        }
      : {
          key: "sales",
          header: "확정 거래액",
          width: 140,
          align: "right" as const,
          render: (row) => won(row.confirmedSalesAmount),
        },
  ];
}

export const REFUND_COLUMNS: Array<PanelColumn<ClawbackListItem>> = [
  { key: "status", header: "지금", width: 120, render: clawbackText },
  {
    key: "number",
    header: "차감번호",
    width: 124,
    render: (row) => row.clawbackNumber,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 130,
    render: (row) => <Mark text={row.brandName} />,
  },
  {
    key: "order",
    header: "환불한 주문",
    width: 150,
    render: (row) => <Mark text={row.orderNumber} />,
  },
  {
    key: "origin",
    header: "환불한 정산",
    width: 124,
    render: (row) => row.originSettlementNumber ?? "—",
  },
  {
    key: "refund",
    header: "환불 금액",
    width: 110,
    align: "right",
    render: (row) => won(row.refundAmount),
  },
  {
    key: "claim",
    header: "돌려받을 금액",
    width: 116,
    align: "right",
    render: (row) => won(row.brandAmount),
  },
  {
    key: "next",
    header: <span className="pl-5">다음에 일어날 일</span>,
    render: (row) => (
      <span className="pl-5" title={clawbackNext(row)}>
        {clawbackNext(row)}
      </span>
    ),
  },
];

function paidText(row: SettlementListItem) {
  if (row.status === "PAID") return md(row.scheduleAt);
  // 예정일이 지났는데 남아 있으면 세금계산서를 기다리는 것이라 날짜가 없다
  if (
    row.status === "PAYOUT_SCHEDULED" &&
    row.scheduleAt &&
    !kst(row.scheduleAt).isBefore(kst(new Date().toISOString()), "day")
  )
    return `${md(row.scheduleAt)} 예정`;
  return <span className={TEXT_QUIET}>미정</span>;
}

export function searchColumns(
  keyword: string
): Array<PanelColumn<SettlementListItem>> {
  return [
    {
      key: "status",
      header: "지금",
      width: 138,
      render: (row) =>
        row.status === "PAYOUT_FAILED" ? (
          <span className={TEXT_OVER}>{STATUS_TEXT[row.status]}</span>
        ) : (
          STATUS_TEXT[row.status]
        ),
    },
    {
      key: "number",
      header: "정산번호",
      width: 130,
      render: (row) => <Mark text={row.settlementNumber} keyword={keyword} />,
    },
    {
      key: "title",
      header: "공구",
      render: (row) => <Mark text={row.groupBuyTitle} keyword={keyword} />,
    },
    {
      key: "brand",
      header: "브랜드",
      width: 140,
      render: (row) => <Mark text={row.brandName} keyword={keyword} />,
    },
    {
      key: "brandAmount",
      header: "브랜드에게",
      width: 120,
      align: "right",
      render: (row) => won(row.brandPayoutAmount),
    },
    {
      key: "creator",
      header: <span className="pl-5">인플루언서</span>,
      width: 160,
      render: (row) => (
        <span className="pl-5">
          <Mark text={row.showroomName} keyword={keyword} />
        </span>
      ),
    },
    {
      key: "creatorAmount",
      header: "인플루언서에게",
      width: 120,
      align: "right",
      render: (row) => won(row.creatorPayoutAmount),
    },
    {
      key: "paidAt",
      header: <span className="pl-5">지급일</span>,
      width: 150,
      render: (row) => <span className="pl-5">{paidText(row)}</span>,
    },
  ];
}
