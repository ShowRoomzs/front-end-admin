import { DueLabel } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_FAINT, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { toKstDate, todayInKst } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import Highlight from "@/features/contract/components/shared/Highlight";
import { GROUP_BUY_STATUS_LABEL } from "@/features/contract/constants/params";
import { monthDayRange } from "@/features/contract/utils/datetime";
import { formatKRW } from "@/features/contract/utils/format";
import type { GroupBuyTaskRow } from "@/features/groupBuy/hooks/useGroupBuyTasks";
import type {
  AdminGroupBuyDetail,
  AdminGroupBuyListItem,
} from "@/features/groupBuy/types";
import {
  beforeStatus,
  count,
  isSelling,
  orderCount,
  preparedQuantity,
  salesAmount,
  sellingStatus,
  soldQuantity,
  TASK_LABEL,
  taskOf,
} from "@/features/groupBuy/utils/view";
import type { ReactNode } from "react";

type Item = AdminGroupBuyListItem;
type Details = Map<number, AdminGroupBuyDetail>;

const monthDay = (at: string) => parseServerDateTime(at).format("MM.DD");
const daysFromToday = (at: string) =>
  toKstDate(parseServerDateTime(at)).diff(todayInKst(), "day");

const quiet = (text: ReactNode) => <span className={TEXT_QUIET}>{text}</span>;

const names = (keyword: string): Array<PanelColumn<Item>> => [
  {
    key: "brand",
    header: "브랜드",
    width: 150,
    render: (item) => <Highlight text={item.brandName} keyword={keyword} />,
  },
  {
    key: "creator",
    header: "인플루언서",
    width: 160,
    render: (item) => <Highlight text={item.creatorName} keyword={keyword} />,
  },
];

const title = (keyword: string): PanelColumn<Item> => ({
  key: "title",
  header: "공구",
  render: (item) => (
    <b title={item.title} className="font-semibold">
      <Highlight text={item.title} keyword={keyword} />
    </b>
  ),
});

/** 「08.20 시작」 · 「241 / 600 판매」 */
function taskNow(detail: AdminGroupBuyDetail) {
  if (!isSelling(detail)) return `${monthDay(detail.timeline.startAt)} 시작`;
  const sold = soldQuantity(detail);
  return sold === null
    ? ""
    : `${count(sold)} / ${count(preparedQuantity(detail))} 판매`;
}

export function taskColumns(
  keyword: string
): Array<PanelColumn<GroupBuyTaskRow>> {
  const [brand, creator] = names(keyword);
  return [
    {
      key: "task",
      header: "할 일",
      width: 150,
      render: ({ detail }) => {
        const task = detail && taskOf(detail);
        return task && <b className="font-semibold">{TASK_LABEL[task]}</b>;
      },
    },
    {
      key: "title",
      header: "공구",
      render: ({ item }) => <Highlight text={item.title} keyword={keyword} />,
    },
    { ...brand, render: ({ item }) => brand.render(item, false) },
    { ...creator, render: ({ item }) => creator.render(item, false) },
    {
      key: "due",
      header: "기한",
      width: 140,
      render: ({ due }) => due && <DueLabel due={due.info} />,
    },
    {
      key: "now",
      header: "지금",
      width: 150,
      render: ({ detail }) => detail && taskNow(detail),
    },
  ];
}

export const beforeColumns = (keyword: string): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword),
  { key: "status", header: "상태", width: 160, render: beforeStatus },
  {
    key: "period",
    header: "판매 기간",
    width: 150,
    render: (item) => monthDayRange(item.startAt, item.endAt),
  },
  {
    key: "start",
    header: "시작일",
    width: 150,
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

export const sellingColumns = (
  keyword: string,
  details: Details
): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword),
  {
    key: "status",
    header: "상태",
    width: 110,
    render: (item) => {
      const status = sellingStatus(item);
      return status === "판매 중" ? quiet(status) : status;
    },
  },
  {
    key: "sold",
    header: "판매 / 준비 물량",
    width: 130,
    align: "right",
    render: (item) => {
      const detail = details.get(item.groupBuyId);
      const sold = detail && soldQuantity(detail);
      if (!detail || sold === null || sold === undefined) return null;
      return (
        <>
          {count(sold)} {quiet(`/ ${count(preparedQuantity(detail))}`)}
        </>
      );
    },
  },
  {
    key: "amount",
    header: "판매 금액",
    width: 120,
    align: "right",
    render: (item) => {
      const detail = details.get(item.groupBuyId);
      const amount = detail && salesAmount(detail);
      return amount !== null && amount !== undefined && formatKRW(amount);
    },
  },
  {
    key: "end",
    header: "종료일",
    width: 130,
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

export const closedColumns = (
  keyword: string,
  details: Details
): Array<PanelColumn<Item>> => [
  title(keyword),
  ...names(keyword),
  {
    key: "status",
    header: "상태",
    width: 120,
    render: (item) => {
      const label = GROUP_BUY_STATUS_LABEL[item.status] ?? item.statusLabel;
      return item.status === "SETTLED" ? quiet(label) : label;
    },
  },
  {
    key: "left",
    header: "남은 주문",
    width: 120,
    align: "right",
    render: (item) => {
      if (item.status === "TERMINATED") return none;
      const closure = details.get(item.groupBuyId)?.afterEnd?.orderClosure;
      if (!closure) return null;
      return closure.unclosedCount > 0
        ? `${count(closure.unclosedCount)}건`
        : none;
    },
  },
  {
    key: "amount",
    header: "판매 금액",
    width: 120,
    align: "right",
    render: (item) => {
      if (item.status === "TERMINATED") return none;
      const detail = details.get(item.groupBuyId);
      if (!detail) return null;
      const amount = salesAmount(detail);
      if (amount !== null) return formatKRW(amount);
      // 중단된 공구의 금액은 서버가 주지 않는다(AG-28)
      return orderCount(detail) === 0 ? (
        none
      ) : (
        <span className={TEXT_FAINT}>–</span>
      );
    },
  },
  {
    key: "end",
    header: "종료일",
    width: 120,
    align: "right",
    render: (item) => {
      const detail = details.get(item.groupBuyId);
      return detail && monthDay(detail.groupBuy.endedAt ?? item.endAt);
    },
  },
];
