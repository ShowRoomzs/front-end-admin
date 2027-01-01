import { DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_FAINT, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { toKstDate, todayInKst } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import Highlight from "@/features/contract/components/shared/Highlight";
import { GROUP_BUY_STATUS_LABEL } from "@/features/contract/constants/params";
import { monthDayRange } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import type {
  AdminGroupBuyListItem,
  AdminGroupBuyTodoItem,
} from "@/features/groupBuy/types";
import {
  count,
  sellingStatus,
  TASK_LABEL,
  taskDueUnit,
} from "@/features/groupBuy/utils/view";
import type { ReactNode } from "react";

type Item = AdminGroupBuyListItem;

const monthDay = (at: string) => parseServerDateTime(at).format("MM.DD");
const daysFromToday = (at: string) =>
  toKstDate(parseServerDateTime(at)).diff(todayInKst(), "day");

const quiet = (text: ReactNode) => <span className={TEXT_QUIET}>{text}</span>;

/** 열 폭은 시안 표의 %를 그대로 쓴다. 마지막 열이 남는 폭을 갖는다 */
const names = (
  keyword: string,
  brandWidth: `${number}%`,
  creatorWidth: `${number}%`
): Array<PanelColumn<Pick<Item, "brandName" | "creatorName">>> => [
  {
    key: "brand",
    header: "브랜드",
    width: brandWidth,
    render: (item) => <Highlight text={item.brandName} keyword={keyword} />,
  },
  {
    key: "creator",
    header: "인플루언서",
    width: creatorWidth,
    render: (item) => <Highlight text={item.creatorName} keyword={keyword} />,
  },
];

const title = (keyword: string): PanelColumn<Item> => ({
  key: "title",
  header: "공구",
  width: "25%",
  render: (item) => (
    <b title={item.title} className="font-semibold">
      <Highlight text={item.title} keyword={keyword} />
    </b>
  ),
});

/** 「08.20 시작」 · 「241 / 600 판매」 */
const taskNow = (row: AdminGroupBuyTodoItem) =>
  row.status === "PREPARING" || row.status === "READY"
    ? `${monthDay(row.startAt)} 시작`
    : `${count(row.soldQuantity)} / ${count(row.minQuantity)} 판매`;

export const taskColumns = (
  keyword: string
): Array<PanelColumn<AdminGroupBuyTodoItem>> => [
  {
    key: "task",
    header: "할 일",
    width: "15%",
    render: (row) => (
      <b className="font-semibold">{TASK_LABEL[row.kind] ?? row.kindLabel}</b>
    ),
  },
  {
    key: "title",
    header: "공구",
    width: "25%",
    render: (row) => <Highlight text={row.title} keyword={keyword} />,
  },
  ...names(keyword, "15%", "16%"),
  {
    key: "due",
    header: "기한",
    width: "14%",
    render: (row) => <DueText dueAt={row.dueAt} unit={taskDueUnit(row.kind)} />,
  },
  { key: "now", header: "지금", render: taskNow },
];

export const beforeColumns = (keyword: string): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword, "15%", "16%"),
  {
    key: "status",
    header: "상태",
    width: "16%",
    render: (item) => item.beforeOpenStepLabel,
  },
  {
    key: "period",
    header: "판매 기간",
    width: "15%",
    render: (item) => monthDayRange(item.startAt, item.endAt),
  },
  {
    key: "start",
    header: "시작일",
    align: "right",
    render: (item) => {
      const days = daysFromToday(item.startAt);
      return (
        <>
          {monthDay(item.startAt)}{" "}
          {quiet(days > 0 ? `${days}일 뒤` : days === 0 ? "오늘" : "지남")}
        </>
      );
    },
  },
];

export const sellingColumns = (keyword: string): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword, "14%", "15%"),
  {
    key: "status",
    header: "상태",
    width: "11%",
    render: (item) => {
      const status = sellingStatus(item);
      return status === "판매 중" ? quiet(status) : status;
    },
  },
  {
    key: "sold",
    header: "판매 / 준비 물량",
    width: "12.4%",
    align: "right",
    render: (item) => (
      <>
        {count(item.soldQuantity)} {quiet(`/ ${count(item.minQuantity)}`)}
      </>
    ),
  },
  {
    key: "amount",
    header: "판매 금액",
    width: "11%",
    align: "right",
    render: (item) => formatKRW(item.salesAmount),
  },
  {
    key: "end",
    header: "종료일",
    align: "right",
    render: (item) => {
      const days = daysFromToday(item.endAt);
      return (
        <>
          {monthDay(item.endAt)}{" "}
          {days >= 0 && quiet(days === 0 ? "오늘" : `${days}일 남음`)}
        </>
      );
    },
  },
];

const none = <span className={TEXT_FAINT}>없음</span>;

export const closedColumns = (keyword: string): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword, "14%", "15%"),
  {
    key: "status",
    header: "상태",
    width: "12%",
    render: (item) => {
      const label = GROUP_BUY_STATUS_LABEL[item.status] ?? item.statusLabel;
      return item.status === "SETTLED" ? quiet(label) : label;
    },
  },
  {
    key: "left",
    header: "남은 주문",
    width: "12%",
    align: "right",
    render: (item) =>
      item.remainingOrders > 0 ? `${count(item.remainingOrders)}건` : none,
  },
  {
    key: "amount",
    header: "판매 금액",
    width: "12%",
    align: "right",
    // 열린 적이 없는 공구는 판매 금액이 없다
    render: (item) =>
      item.salesAmount > 0 ? formatKRW(item.salesAmount) : none,
  },
  {
    key: "end",
    header: "종료일",
    align: "right",
    render: (item) => monthDay(item.endedAt ?? item.endAt),
  },
];
