import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { formatShortDateTime, formatWon } from "@/features/order/utils/format";
import type { RefundItem, RefundListTab } from "@/features/refund/types";
import {
  refundStateLabel,
  refundTaskLabel,
} from "@/features/refund/utils/view";

type RefundColumn = PanelColumn<RefundItem>;

const number: RefundColumn = {
  key: "number",
  header: "환불번호",
  width: 110,
  render: ({ refundNo }) => <b className="font-semibold">{refundNo}</b>,
};
const brand: RefundColumn = {
  key: "brand",
  header: "브랜드",
  width: 150,
  render: ({ brandName }) => brandName,
};
const reason: RefundColumn = {
  key: "reason",
  header: "환불 사유",
  render: ({ reasonLabel, sourceLabel, sourceRef }) => {
    const label = reasonLabel ?? sourceLabel;
    return (
      <span title={label}>
        {label}
        {sourceRef && <span className="ml-2 text-sz-n-600">{sourceRef}</span>}
      </span>
    );
  },
};
const payment: RefundColumn = {
  key: "payment",
  header: "보낼 곳",
  width: 150,
  render: ({ method, paymentMethodLabel }) =>
    method === "BANK_TRANSFER"
      ? "환불계좌"
      : (paymentMethodLabel ?? "결제 없음"),
};
const amount: RefundColumn = {
  key: "amount",
  header: "금액",
  width: 110,
  align: "right",
  render: (item) => formatWon(item.amount),
};
const order: RefundColumn = {
  key: "order",
  header: "주문번호",
  width: 170,
  render: ({ orderNumber }) => orderNumber,
};
const createdAt: RefundColumn = {
  key: "createdAt",
  header: "환불 요청",
  width: 120,
  render: (item) => formatShortDateTime(item.createdAt),
};
const executedAt: RefundColumn = {
  key: "executedAt",
  header: "처리한 때",
  width: 120,
  render: (item) =>
    item.executedAt ? formatShortDateTime(item.executedAt) : "",
};
const state: RefundColumn = {
  key: "state",
  header: "지금",
  width: 130,
  render: (item) => refundStateLabel(item),
};

/** 칸마다 다른 열 — 소비자 · 기한 · 처리한 사람 · 마지막 메모는 서버가 주면 붙인다(AH-30) */
export const REFUND_COLUMNS: Record<
  Exclude<RefundListTab, "VOID">,
  Array<RefundColumn>
> = {
  TASK: [
    {
      key: "task",
      header: "할 일",
      width: 130,
      render: (item) => (
        <b className="font-semibold">{refundTaskLabel(item)}</b>
      ),
    },
    { ...number, render: ({ refundNo }) => refundNo },
    brand,
    reason,
    payment,
    amount,
    createdAt,
    order,
  ],
  WAITING: [
    {
      ...state,
      width: 150,
      render: ({ status }) =>
        status === "EXECUTING" ? "PG 결과 확인 중" : "계좌 등록 기다림",
    },
    number,
    brand,
    reason,
    payment,
    amount,
    {
      key: "next",
      header: "다음에 일어날 일",
      width: 260,
      render: ({ status }) =>
        status === "EXECUTING"
          ? "결과가 오면 완료나 실패로 바뀜"
          : "소비자가 계좌를 등록하면 처리할 일로",
    },
  ],
  DONE: [number, brand, reason, payment, amount, executedAt, order],
  ALL: [state, number, brand, reason, payment, amount, executedAt, order],
};
