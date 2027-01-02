import {
  FirstLine,
  GroupLines,
} from "@/features/order/components/list/GroupLines";
import { ShipmentLines } from "@/features/order/components/list/ShipmentLines";
import { DueText } from "@/common/components/Panel/DueText";
import { TEXT_OVER, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import {
  issueLabel,
  STALL_CHOICE_TEXT,
} from "@/features/order/constants/labels";
import { TAB_STATUS } from "@/features/order/constants/params";
import type {
  AdminOrderGroupSummary,
  AdminOrderListItem,
  OrderListState,
} from "@/features/order/types";
import {
  formatMonthDay,
  formatNumber,
  formatShortDateTime,
} from "@/features/order/utils/format";
import type { ReactNode } from "react";

/** 고른 칸에 걸린 브랜드만 적는다. 전체와 검색 결과는 모두 */
function groupsOf(
  order: AdminOrderListItem,
  { tab, only, keyword }: OrderListState
) {
  const status = only === "RETURNING" ? "RETURNING" : TAB_STATUS[tab];
  const matched = order.groups.filter((group) => {
    if (keyword) return true;
    if (tab === "ISSUE") return issueLabel(group) !== null;
    if (only === "SHIP_OVERDUE") return group.shipOverdue;
    if (only === "CANCEL_REQUESTED") return group.cancelRequested;
    return !status || group.status === status;
  });
  return matched.length > 0 ? matched : order.groups;
}

/** 배송 이상의 「다음에 일어날 일」 */
function nextText({ status, trackingAlert, ...group }: AdminOrderGroupSummary) {
  if (status === "RETURNING") return "반송되면 전액 자동 환불";
  if (trackingAlert === "PICKUP_UNCONFIRMED") {
    return "브랜드가 택배사에 확인하는 중";
  }
  const { stallChoice, purchaseConfirm } = group;
  switch (stallChoice?.state) {
    case "WAITING":
      return stallChoice.opensAt
        ? `${formatMonthDay(stallChoice.opensAt)}부터 소비자가 재발송 · 환불 선택`
        : STALL_CHOICE_TEXT.waiting(stallChoice.daysUntilOpen);
    case "OPEN":
      return purchaseConfirm?.dueAt
        ? `소비자가 고르는 중 · 안 고르면 ${formatMonthDay(purchaseConfirm.dueAt)} 자동 구매확정`
        : STALL_CHOICE_TEXT.open;
    case "CHOSEN":
      return STALL_CHOICE_TEXT.chosen(stallChoice.choiceLabel);
    default:
      return "";
  }
}

/** 「등록 후 26시간」 → 「26시간」, 「8일째 기록 없음」 → 「8일」 — 앞에 유형이 있어 짧게 적는다 */
const shortElapsed = (label: string | null) =>
  label?.replace(/^등록 후 /, "").replace(/일(째 기록 없음| 무갱신)$/, "일");

/** 확인할 것 — 취소 요청 · 나눠 보낸 주문 · 배송 이상 · 반품·교환 */
function checkText(group: AdminOrderGroupSummary) {
  const issue = issueLabel(group);
  const { claim, itemCount, shippedItemCount } = group;
  return [
    group.cancelRequested && "취소 요청 · 브랜드 응답 대기",
    shippedItemCount > 0 &&
      shippedItemCount < itemCount &&
      `상품 ${itemCount}개 중 ${shippedItemCount}개 보냄`,
    issue &&
      [issue, shortElapsed(group.issueElapsedLabel)]
        .filter(Boolean)
        .join(" · "),
    claim &&
      `${claim.label}${claim.count > 1 ? ` 외 ${claim.count - 1}건` : ""}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

const shipmentCount = (group: AdminOrderGroupSummary) =>
  Math.max(1, group.shipments.length);

const dateText = (value: string | null) =>
  value ? formatMonthDay(value) : "—";

type OrderColumn = PanelColumn<AdminOrderListItem>;

/** 칸마다 다른 열(시안 A2 ~ A3-d) */
export function orderColumns(state: OrderListState): Array<OrderColumn> {
  const hasInvoice = !state.keyword && state.tab === "SHIPPING";
  const lines =
    (render: (group: AdminOrderGroupSummary) => ReactNode) =>
    (order: AdminOrderListItem) => (
      <GroupLines
        groups={groupsOf(order, state)}
        render={render}
        // 배송중 칸에서만 송장 수만큼 줄이 늘어난다
        lineCount={hasInvoice ? shipmentCount : undefined}
      />
    );

  const first =
    (render: (order: AdminOrderListItem) => ReactNode) =>
    (order: AdminOrderListItem) => (
      <FirstLine
        groups={groupsOf(order, state)}
        lineCount={hasInvoice ? shipmentCount : undefined}
      >
        {render(order)}
      </FirstLine>
    );

  const number: OrderColumn = {
    key: "number",
    header: "주문번호",
    width: 146,
    render: first((order) => (
      <span
        className={state.tab === "ISSUE" ? undefined : "font-semibold"}
        title={order.orderNumber}
      >
        {order.orderNumber}
      </span>
    )),
  };
  const paidAt: OrderColumn = {
    key: "paidAt",
    header: "결제 일시",
    width: 104,
    narrowWidth: 96,
    render: first((order) => formatShortDateTime(order.paidAt)),
  };
  const recipient: OrderColumn = {
    key: "recipient",
    header: "받는 사람",
    width: 84,
    narrowWidth: 74,
    render: first((order) => order.recipientName),
  };
  const brand: OrderColumn = {
    key: "brand",
    header: "브랜드",
    width: 104,
    narrowWidth: 92,
    render: lines((group) => group.brandName),
  };
  const groupBuy: OrderColumn = {
    key: "groupBuy",
    header: "공구",
    render: lines((group) => group.groupBuyTitle ?? "—"),
  };
  const amount: OrderColumn = {
    key: "amount",
    header: "결제 금액",
    width: 96,
    align: "right",
    render: first((order) =>
      formatNumber(
        groupsOf(order, state).reduce((sum, group) => sum + group.amount, 0)
      )
    ),
  };
  const check: OrderColumn = {
    key: "check",
    header: "확인할 것",
    width: 230,
    render: lines((group) => {
      const text = checkText(group);
      return <span title={text}>{text}</span>;
    }),
  };
  const invoice: OrderColumn = {
    key: "invoice",
    header: "송장",
    width: 246,
    narrowWidth: 190,
    render: lines((group) => (
      <ShipmentLines
        group={group}
        isIssueOnly={state.tab === "ISSUE"}
        render={({ invoice, names }) => (
          <span title={[invoice, names].filter(Boolean).join(" ")}>
            {invoice}
            {names && <span className={`ml-2 ${TEXT_QUIET}`}>{names}</span>}
          </span>
        )}
      />
    )),
  };

  const status: OrderColumn = {
    key: "status",
    header: "상태",
    width: 100,
    render: lines((group) => group.statusLabel),
  };

  const all = [
    number,
    paidAt,
    recipient,
    brand,
    groupBuy,
    amount,
    status,
    check,
  ];
  if (state.keyword) return all;

  switch (state.tab) {
    case "ISSUE":
      return [
        {
          key: "kind",
          header: "유형",
          width: 140,
          render: lines((group) => (
            <b className="font-semibold">{issueLabel(group)}</b>
          )),
        },
        { ...number, width: 116 },
        recipient,
        brand,
        { ...invoice, width: 292 },
        {
          key: "now",
          header: "지금",
          width: 124,
          render: lines((group) => group.issueElapsedLabel),
        },
        {
          key: "next",
          header: "다음에 일어날 일",
          render: lines((group) => {
            const text = nextText(group);
            return <span title={text}>{text}</span>;
          }),
        },
      ];
    case "NEW":
    case "PREPARING":
      return [
        number,
        paidAt,
        recipient,
        brand,
        groupBuy,
        amount,
        {
          key: "due",
          header: "발송 기한",
          width: 110,
          render: lines((group) =>
            group.cancelRequested ? (
              <span className={TEXT_QUIET}>멈춤</span>
            ) : (
              <DueText dueAt={group.shipDueAt} unit="business" />
            )
          ),
        },
        check,
      ];
    case "SHIPPING":
      return [
        number,
        paidAt,
        recipient,
        brand,
        groupBuy,
        invoice,
        {
          key: "last",
          header: "마지막 기록",
          width: 158,
          narrowWidth: 152,
          render: lines((group) => (
            <ShipmentLines group={group} render={({ last }) => last} />
          )),
        },
        { ...check, width: 172, narrowWidth: 110 },
      ];
    case "DELIVERED":
    case "CONFIRMED":
      return [
        number,
        paidAt,
        recipient,
        brand,
        groupBuy,
        amount,
        {
          key: "deliveredAt",
          header: "배송완료일",
          width: 96,
          render: lines((group) => dateText(group.deliveredAt)),
        },
        {
          key: "confirm",
          header: "구매확정일",
          width: 110,
          render: lines(({ purchaseConfirm }) => {
            if (purchaseConfirm?.confirmedAt) {
              return formatMonthDay(purchaseConfirm.confirmedAt);
            }
            if (purchaseConfirm?.paused) {
              return <span className={TEXT_QUIET}>멈춤</span>;
            }
            return purchaseConfirm?.dueAt
              ? `${formatMonthDay(purchaseConfirm.dueAt)} 예정`
              : "—";
          }),
        },
        { ...check, width: 180 },
      ];
    case "CANCEL":
      return [
        number,
        paidAt,
        recipient,
        brand,
        groupBuy,
        amount,
        {
          key: "cancelType",
          header: "취소 종류",
          width: 130,
          // 「소비자 취소 · 준비 시작 전」의 앞쪽만
          render: lines(
            ({ cancel }) => cancel?.cancelTypeLabel.split(" · ")[0] ?? "—"
          ),
        },
        {
          key: "cancelledAt",
          header: "취소 일시",
          width: 110,
          render: lines(({ cancel }) =>
            cancel ? formatShortDateTime(cancel.cancelledAt) : "—"
          ),
        },
        {
          key: "refund",
          header: "환불",
          width: 84,
          render: lines(
            ({ refund }) =>
              refund && (
                <span
                  className={refund.status === "FAILED" ? TEXT_OVER : undefined}
                >
                  {refund.statusLabel.replace("환불 ", "")}
                </span>
              )
          ),
        },
      ];
    default:
      return all;
  }
}
