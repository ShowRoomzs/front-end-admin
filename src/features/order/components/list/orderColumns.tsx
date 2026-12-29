import { GroupLines } from "@/features/order/components/list/GroupLines";
import { DueText } from "@/common/components/Panel/DueText";
import { TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import {
  issueLabel,
  STALL_CHOICE_TEXT,
} from "@/features/order/constants/labels";
import { TAB_STATUS } from "@/features/order/constants/params";
import type { ExceptionItem } from "@/features/order/exceptionTypes";
import type {
  AdminOrderGroupSummary,
  AdminOrderListItem,
  AdminOrderStallChoice,
  OrderListState,
} from "@/features/order/types";
import {
  formatNumber,
  formatShortDateTime,
} from "@/features/order/utils/format";
import type { ReactNode } from "react";

/** 고른 칸에 걸린 브랜드만 적는다. 전체와 검색 결과는 모두 */
function groupsOf(
  order: AdminOrderListItem,
  { tab, only, keyword }: OrderListState,
  issues: Map<number, ExceptionItem> | undefined
) {
  const status = only === "RETURNING" ? "RETURNING" : TAB_STATUS[tab];
  const matched = order.groups.filter((group) => {
    if (keyword) return true;
    if (tab === "ISSUE") return issueLabel(group) !== null;
    if (only === "SHIP_OVERDUE") return issues?.has(group.deliveryGroupId);
    if (only === "CANCEL_REQUESTED") return group.cancelRequested;
    return !status || group.status === status;
  });
  return matched.length > 0 ? matched : order.groups;
}

function stallText(choice: AdminOrderStallChoice) {
  switch (choice.state) {
    case "WAITING":
      return STALL_CHOICE_TEXT.waiting(choice.daysUntilOpen);
    case "OPEN":
      return STALL_CHOICE_TEXT.open;
    default:
      return STALL_CHOICE_TEXT.chosen(choice.choiceLabel);
  }
}

/** 확인할 것 — 취소 요청 · 발송이 늦은 주문의 자동 알림 · 배송 이상 · 반품·교환 */
function checkText(
  group: AdminOrderGroupSummary,
  overdue: ExceptionItem | undefined
) {
  const issue = issueLabel(group);
  const { claim } = group;
  return [
    group.cancelRequested && "취소 요청 · 브랜드 응답 대기",
    overdue?.noticeCount != null && `자동 알림 ${overdue.noticeCount}회`,
    overdue?.nextStepLabel,
    issue && [issue, group.issueElapsedLabel].filter(Boolean).join(" · "),
    claim &&
      `${claim.label}${claim.count > 1 ? ` 외 ${claim.count - 1}건` : ""}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function invoiceText(group: AdminOrderGroupSummary) {
  return (
    [group.carrierLabel, group.trackingNumber].filter(Boolean).join(" ") || "—"
  );
}

type OrderColumn = PanelColumn<AdminOrderListItem>;

/** 칸마다 다른 열(시안 A2 ~ A3-d) */
export function orderColumns(
  state: OrderListState,
  issues: Map<number, ExceptionItem> | undefined
): Array<OrderColumn> {
  const lines =
    (render: (group: AdminOrderGroupSummary) => ReactNode) =>
    (order: AdminOrderListItem) => (
      <GroupLines groups={groupsOf(order, state, issues)} render={render} />
    );

  const number: OrderColumn = {
    key: "number",
    header: "주문번호",
    width: 170,
    render: (order) => (
      <b className="font-semibold" title={order.orderNumber}>
        {order.orderNumber}
      </b>
    ),
  };
  const paidAt: OrderColumn = {
    key: "paidAt",
    header: "결제 일시",
    width: 104,
    render: (order) => formatShortDateTime(order.paidAt),
  };
  const recipient: OrderColumn = {
    key: "recipient",
    header: "받는 사람",
    width: 84,
    render: (order) => order.recipientName,
  };
  const brand: OrderColumn = {
    key: "brand",
    header: "브랜드",
    width: 120,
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
    render: (order) =>
      formatNumber(
        groupsOf(order, state, issues).reduce(
          (sum, group) => sum + group.amount,
          0
        )
      ),
  };
  const check: OrderColumn = {
    key: "check",
    header: "확인할 것",
    width: 230,
    render: lines((group) => {
      const text = checkText(
        group,
        state.tab === "ISSUE" ? undefined : issues?.get(group.deliveryGroupId)
      );
      return <span title={text}>{text}</span>;
    }),
  };
  const invoice: OrderColumn = {
    key: "invoice",
    header: "송장",
    width: 200,
    render: lines(invoiceText),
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
        number,
        recipient,
        brand,
        invoice,
        {
          key: "now",
          header: "지금",
          width: 190,
          render: lines((group) =>
            [
              group.issueElapsedLabel,
              issues?.get(group.deliveryGroupId)?.basisLabel,
            ]
              .filter(Boolean)
              .join(" · ")
          ),
        },
        {
          key: "next",
          header: "다음에 일어날 일",
          render: lines((group) => {
            const text = [
              group.stallChoice && stallText(group.stallChoice),
              issues?.get(group.deliveryGroupId)?.handlerLabel,
            ]
              .filter(Boolean)
              .join(" · ");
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
      return [number, paidAt, recipient, brand, groupBuy, invoice, check];
    case "CONFIRMED":
    case "DELIVERED":
    case "CANCEL":
      return [number, paidAt, recipient, brand, groupBuy, amount, check];
    default:
      return all;
  }
}
