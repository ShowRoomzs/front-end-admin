import { DueLabel, DueText } from "@/common/components/Panel/DueText";
import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import Highlight from "@/features/contract/components/shared/Highlight";
import { CLOSED_LABEL } from "@/features/contract/constants/params";
import type { ContractTaskRow } from "@/features/contract/hooks/useContractTasks";
import type {
  AdminContractDetail,
  AdminContractListItem,
} from "@/features/contract/types";
import { monthDayRange } from "@/features/contract/utils/datetime";
import {
  heldName,
  isStartPast,
  signedCount,
  taskNow,
} from "@/features/contract/utils/view";

type Details = Map<number, AdminContractDetail>;
type Item = AdminContractListItem;

const titleOf = (item: Item) => item.title ?? "(공구명 없음)";

/** 「공구」 칸. 할 일 · 지금 칸이 앞에 있으면 굵게 쓰지 않는다 */
const nameColumns = (keyword: string, isBold: boolean) => ({
  title: {
    key: "title",
    header: "공구",
    render: (item) => (
      <span
        title={titleOf(item)}
        className={isBold ? "font-semibold" : undefined}
      >
        <Highlight text={titleOf(item)} keyword={keyword} />
      </span>
    ),
  } satisfies PanelColumn<Item>,
  brand: {
    key: "brand",
    header: "브랜드",
    width: 160,
    render: (item) => <Highlight text={item.brandName} keyword={keyword} />,
  } satisfies PanelColumn<Item>,
  creator: {
    key: "creator",
    header: "인플루언서",
    width: 160,
    render: (item) => (
      <Highlight text={item.creatorName ?? "–"} keyword={keyword} />
    ),
  } satisfies PanelColumn<Item>,
});

export function taskColumns(
  keyword: string,
  details: Details
): Array<PanelColumn<ContractTaskRow>> {
  const { title, brand, creator } = nameColumns(keyword, false);
  return [
    {
      key: "task",
      header: "할 일",
      width: 120,
      render: (row) => <b className="font-semibold">{row.label}</b>,
    },
    { ...title, render: ({ item }) => title.render(item) },
    { ...brand, render: ({ item }) => brand.render(item) },
    { ...creator, render: ({ item }) => creator.render(item) },
    {
      key: "due",
      header: "기한",
      width: 130,
      render: ({ due }) => due && <DueLabel due={due.info} />,
    },
    {
      key: "now",
      header: "지금",
      width: 170,
      render: ({ queue, item }) =>
        taskNow(queue, item, details.get(item.contractId)),
    },
  ];
}

function waitingFor(item: Item, detail: AdminContractDetail | undefined) {
  if (item.sanctionHold) {
    return `${heldName(item.sanctionHold, item.brandName, item.creatorName)} 이용 정지 해제`;
  }
  if (item.status === "REVIEW_REJECTED") {
    return isStartPast(item.startAt)
      ? "공구 시작일 지남"
      : "브랜드가 고치는 중";
  }
  return detail ? `서명 ${signedCount(detail)} / 2` : "";
}

export function waitColumns(
  keyword: string,
  details: Details
): Array<PanelColumn<Item>> {
  const { title, brand, creator } = nameColumns(keyword, false);
  return [
    {
      key: "state",
      header: "지금",
      width: 120,
      render: (item) => (
        <b className="font-semibold">
          {item.sanctionHold
            ? "멈춤"
            : item.status === "REVIEW_REJECTED"
              ? "검토 반려"
              : "서명 중"}
        </b>
      ),
    },
    title,
    brand,
    creator,
    {
      key: "due",
      header: "기한",
      width: 130,
      render: (item) =>
        !item.sanctionHold &&
        item.status === "SIGNING" && (
          <DueText dueAt={details.get(item.contractId)?.signature.deadlineAt} />
        ),
    },
    {
      key: "waiting",
      header: "기다리는 것",
      width: 170,
      render: (item) => waitingFor(item, details.get(item.contractId)),
    },
  ];
}

const period: PanelColumn<Item> = {
  key: "period",
  header: "공구 기간",
  width: 170,
  render: (item) => monthDayRange(item.startAt, item.endAt),
};

/** 공구 상태 · 성립일 · 종료일은 서버 목록에 아직 없다(AG-24) */
const notReady = () => <span className="text-sz-n-500">–</span>;

export const doneColumns = (keyword: string): Array<PanelColumn<Item>> => [
  ...Object.values(nameColumns(keyword, true)),
  { key: "status", header: "공구 상태", width: 120, render: notReady },
  period,
  {
    key: "established",
    header: "계약 성립",
    width: 120,
    align: "right",
    render: notReady,
  },
];

export const closedColumns = (keyword: string): Array<PanelColumn<Item>> => [
  ...Object.values(nameColumns(keyword, true)),
  {
    key: "reason",
    header: "종료 사유",
    width: 120,
    render: (item) => CLOSED_LABEL[item.status] ?? item.statusLabel,
  },
  period,
  {
    key: "closedAt",
    header: "종료일",
    width: 120,
    align: "right",
    render: notReady,
  },
];
