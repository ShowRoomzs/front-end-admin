import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import {
  formatMonthDay,
  formatShortDateTime,
  formatWon,
} from "@/features/order/utils/format";
import { LastMemo } from "@/features/recordMemo/components/LastMemo";
import type { RefundItem, RefundView } from "@/features/refund/types";
import { refundStateLabel, sourceText } from "@/features/refund/utils/view";

type RefundColumn = PanelColumn<RefundItem>;

const number: RefundColumn = {
  key: "number",
  header: "환불번호",
  width: 100,
  narrowWidth: 90,
  render: ({ refundNo }) => refundNo,
};
const brand: RefundColumn = {
  key: "brand",
  header: "브랜드",
  width: 120,
  narrowWidth: 92,
  render: ({ brandName }) => brandName,
};
const reason: RefundColumn = {
  key: "reason",
  header: "환불 사유",
  render: ({
    reasonLabel,
    source,
    sourceLabel,
    sourceRef,
    delayCompensation,
  }) => {
    const label = reasonLabel ?? sourceText(source, sourceLabel);
    const delay =
      delayCompensation && `지연배상금 ${formatWon(delayCompensation)}`;
    return (
      <span title={delay ? `${label} · ${delay}` : label}>
        {label}
        {sourceRef && <span className="ml-2 text-sz-n-600">{sourceRef}</span>}
        {!!delay && (
          <small className="block text-[12px] leading-4 text-sz-n-600">
            {delay}
          </small>
        )}
      </span>
    );
  },
};
const payment: RefundColumn = {
  key: "payment",
  header: "보낼 곳",
  width: 110,
  narrowWidth: 98,
  render: ({ method, paymentMethodLabel }) =>
    method === "BANK_TRANSFER"
      ? "환불계좌"
      : (paymentMethodLabel ?? "결제 없음"),
};
const amount: RefundColumn = {
  key: "amount",
  header: "금액",
  width: 104,
  align: "right",
  render: (item) => formatWon(item.amount),
};
const order: RefundColumn = {
  key: "order",
  header: "주문번호",
  width: 170,
  narrowWidth: 138,
  render: ({ orderNumber }) => orderNumber,
};
const consumer: RefundColumn = {
  key: "consumer",
  header: "소비자",
  width: 90,
  narrowWidth: 74,
  render: ({ consumerName }) => consumerName,
};
const processedAt: RefundColumn = {
  key: "processedAt",
  header: "처리한 때",
  width: 120,
  narrowWidth: 96,
  render: (item) =>
    item.processedAt ? formatShortDateTime(item.processedAt) : "",
};
const processedBy: RefundColumn = {
  key: "processedBy",
  header: "처리한 사람",
  width: 100,
  narrowWidth: 80,
  render: ({ processedByName }) => processedByName,
};
const state: RefundColumn = {
  key: "state",
  header: "지금",
  width: 130,
  render: (item) => refundStateLabel(item),
};

const DONE: Array<RefundColumn> = [
  number,
  consumer,
  brand,
  reason,
  payment,
  amount,
  processedAt,
  processedBy,
  order,
];

/** 칸마다 다른 열 */
export const REFUND_COLUMNS: Record<RefundView, Array<RefundColumn>> = {
  TODO: [
    {
      key: "task",
      header: "할 일",
      width: 120,
      render: ({ todoKindLabel }) => (
        <b className="font-semibold">{todoKindLabel}</b>
      ),
    },
    number,
    consumer,
    brand,
    { ...reason, width: 150 },
    payment,
    amount,
    {
      key: "due",
      header: "기한",
      width: 110,
      render: ({ dueAt }) => <DueText dueAt={dueAt} />,
    },
    {
      key: "memo",
      header: "마지막 메모",
      render: ({ lastMemo }) => <LastMemo memo={lastMemo} />,
    },
  ],
  WAITING: [
    {
      ...state,
      width: 150,
      narrowWidth: 126,
      render: ({ todoKind }) =>
        todoKind === "PG_CHECKING" ? "PG 결과 확인 중" : "계좌 등록 기다림",
    },
    number,
    consumer,
    brand,
    reason,
    payment,
    amount,
    {
      key: "next",
      header: "다음에 일어날 일",
      width: 330,
      narrowWidth: 310,
      render: ({ todoKind, nextNoticeDate }) =>
        todoKind === "PG_CHECKING" ? (
          "결과가 오면 완료나 실패로 바뀜"
        ) : (
          <>
            소비자가 계좌를 등록하면 처리할 일로
            {nextNoticeDate && (
              <small className="ml-2 text-[12px] text-sz-n-600">
                다음 알림 {formatMonthDay(nextNoticeDate)}
              </small>
            )}
          </>
        ),
    },
  ],
  DONE,
  REJECTED: DONE,
  ALL: [{ ...state, width: 110, narrowWidth: 96 }, ...DONE],
};
