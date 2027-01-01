import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_OVER, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { LastMemo } from "@/features/recordMemo/components/LastMemo";
import { Mark } from "@/features/settlement/components/list/Cells";
import { STATUS_TEXT } from "@/features/settlement/constants/params";
import type {
  CashReceiptOverdueItem,
  ClawbackListItem,
  PaidItem,
  PayoutSide,
  SettlementListItem,
  SettlementTodo,
} from "@/features/settlement/types";
import {
  clawbackNext,
  clawbackText,
  todoDueUnit,
  type PayableRow,
} from "@/features/settlement/utils/board";
import { kst, md, signed, won } from "@/features/settlement/utils/format";

/* 표 네 개와 검색 결과의 열(시안 A1 ~ A2). 폭을 비운 열이 남는 자리를 모두 쓴다 */

export const TODO_COLUMNS: Array<PanelColumn<SettlementTodo>> = [
  {
    key: "kind",
    header: "할 일",
    width: 151,
    render: ({ kindLabel }) => <b className="font-semibold">{kindLabel}</b>,
  },
  {
    key: "number",
    header: "정산번호",
    width: 120,
    render: (todo) => todo.settlementNumber,
  },
  {
    key: "title",
    header: "공구",
    width: 149,
    render: (todo) => <Mark text={todo.groupBuyTitle} />,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 104,
    render: (todo) => <Mark text={todo.brandName} />,
  },
  {
    key: "creator",
    header: "인플루언서",
    width: 110,
    render: (todo) => <Mark text={todo.showroomName} />,
  },
  {
    key: "amount",
    header: "금액",
    width: 114,
    align: "right",
    render: ({ amount }) => (amount < 0 ? signed(amount) : won(amount)),
  },
  {
    key: "due",
    header: <span className="pl-5">기한</span>,
    width: 122,
    render: ({ dueAt, kind }) => (
      <span className="pl-5">
        {dueAt ? <DueText dueAt={dueAt} unit={todoDueUnit(kind)} /> : "—"}
      </span>
    ),
  },
  {
    key: "memo",
    header: "마지막 메모",
    render: ({ lastMemo }) => <LastMemo memo={lastMemo} />,
  },
];

/** 이미 보낸 쪽은 금액 대신 보낸 날을 적는다 */
function payoutCell({ amount, paidAt }: PayoutSide) {
  if (!paidAt) return won(amount);
  return <span className={TEXT_QUIET}>{md(paidAt)} 지급</span>;
}

export const PAYABLE_COLUMNS: Array<PanelColumn<PayableRow>> = [
  {
    key: "status",
    header: "지금",
    width: 132,
    render: ({ isFailed, text }) =>
      isFailed ? <span className={TEXT_OVER}>{text}</span> : text,
  },
  {
    key: "number",
    header: "정산번호",
    width: 124,
    narrowWidth: 112,
    render: ({ row }) => row.settlementNumber,
  },
  {
    key: "title",
    header: "공구",
    width: 168,
    narrowWidth: 112,
    render: ({ row }) => <Mark text={row.groupBuyTitle} />,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 104,
    narrowWidth: 92,
    render: ({ row }) => <Mark text={row.brandName} />,
  },
  {
    key: "brandAmount",
    header: "브랜드에게",
    width: 112,
    align: "right",
    render: ({ row }) => payoutCell(row.brand),
  },
  {
    key: "creator",
    header: <span className="pl-3">인플루언서</span>,
    width: 128,
    narrowWidth: 110,
    render: ({ row }) => (
      <span className="pl-3">
        <Mark text={row.showroomName} />
      </span>
    ),
  },
  {
    key: "creatorAmount",
    header: "인플루언서에게",
    width: 116,
    align: "right",
    render: ({ row }) => payoutCell(row.creator),
  },
  {
    key: "next",
    header: <span className="pl-3">다음에 일어날 일</span>,
    render: ({ next, isNear }) => (
      <span className="pl-3" title={next}>
        {isNear ? (
          <b className="font-semibold text-sz-warning-text">{next}</b>
        ) : (
          next
        )}
      </span>
    ),
  },
];

/** 현금영수증 미제출만 볼 때는 확정 거래액 대신 제출 기한을 보인다 */
export function paidColumns(
  overdue: Map<number, CashReceiptOverdueItem> | null
): Array<PanelColumn<PaidItem>> {
  return [
    {
      key: "paidAt",
      header: "지급일",
      width: 68,
      render: (row) => md(row.paidAt),
    },
    {
      key: "number",
      header: "정산번호",
      width: 122,
      narrowWidth: 106,
      render: (row) => row.settlementNumber,
    },
    {
      key: "title",
      header: "공구",
      width: 146,
      narrowWidth: 96,
      render: (row) => <Mark text={row.groupBuyTitle} />,
    },
    {
      key: "brand",
      header: "브랜드",
      width: 100,
      narrowWidth: 84,
      render: (row) => <Mark text={row.brandName} />,
    },
    {
      key: "brandAmount",
      header: "브랜드에게",
      width: 108,
      align: "right",
      render: (row) => won(row.brandAmount),
    },
    {
      key: "creator",
      header: <span className="pl-3">인플루언서</span>,
      width: 124,
      narrowWidth: 98,
      render: (row) => (
        <span className="pl-3">
          <Mark text={row.showroomName} />
        </span>
      ),
    },
    {
      key: "creatorAmount",
      header: "인플루언서에게",
      width: 108,
      align: "right",
      render: (row) => won(row.creatorAmount),
    },
    {
      key: "withholding",
      header: "원천징수",
      width: 110,
      narrowWidth: 104,
      align: "right",
      render: ({ withholdingAmount }) =>
        withholdingAmount === 0 ? "없음" : won(withholdingAmount),
    },
    {
      key: "pgFee",
      header: "결제 수수료",
      width: 116,
      narrowWidth: 104,
      align: "right",
      render: (row) => won(row.pgFeeAmount),
    },
    overdue
      ? {
          key: "receipt",
          header: "현금영수증 제출 기한",
          align: "right" as const,
          render: (row) => (
            <DueText dueAt={overdue.get(row.settlementId)?.submitDueDate} />
          ),
        }
      : {
          key: "sales",
          header: "확정 거래액",
          align: "right" as const,
          render: (row) => won(row.confirmedSalesAmount),
        },
  ];
}

export const REFUND_COLUMNS: Array<PanelColumn<ClawbackListItem>> = [
  {
    key: "status",
    header: "지금",
    width: 120,
    narrowWidth: 100,
    render: clawbackText,
  },
  {
    key: "number",
    header: "차감번호",
    width: 124,
    narrowWidth: 108,
    render: (row) => row.clawbackNumber,
  },
  {
    key: "brand",
    header: "브랜드",
    width: 130,
    narrowWidth: 100,
    render: (row) => <Mark text={row.brandName} />,
  },
  {
    key: "order",
    header: "환불한 주문",
    width: 150,
    narrowWidth: 130,
    render: (row) => <Mark text={row.orderNumber} />,
  },
  {
    key: "origin",
    header: "환불한 정산",
    width: 124,
    narrowWidth: 112,
    render: (row) => row.originSettlementNumber ?? "—",
  },
  {
    key: "refund",
    header: "환불 금액",
    width: 110,
    narrowWidth: 104,
    align: "right",
    render: (row) => won(row.refundAmount),
  },
  {
    key: "claim",
    header: "돌려받을 금액",
    width: 116,
    narrowWidth: 106,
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
      narrowWidth: 118,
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
      narrowWidth: 112,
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
      narrowWidth: 104,
      render: (row) => <Mark text={row.brandName} keyword={keyword} />,
    },
    {
      key: "brandAmount",
      header: "브랜드에게",
      width: 120,
      narrowWidth: 108,
      align: "right",
      render: (row) => won(row.brandPayoutAmount),
    },
    {
      key: "creator",
      header: <span className="pl-5">인플루언서</span>,
      width: 160,
      narrowWidth: 126,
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
      narrowWidth: 108,
      align: "right",
      render: (row) => won(row.creatorPayoutAmount),
    },
    {
      key: "paidAt",
      header: <span className="pl-5">지급일</span>,
      width: 150,
      narrowWidth: 110,
      render: (row) => <span className="pl-5">{paidText(row)}</span>,
    },
  ];
}
