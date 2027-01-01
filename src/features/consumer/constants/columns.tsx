import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { Highlight } from "@/features/consumer/components/Highlight";
import type {
  ConsumerListItem,
  ConsumerSort,
} from "@/features/consumer/types/consumer";
import { consumerStatus, phoneKeyword } from "@/features/consumer/utils/view";
import {
  AmountCell,
  MemberStatusText,
  TaskCell,
  TaskDueCell,
} from "@/features/memberShared/components/panel/memberCells";
import { eventDate } from "@/features/memberShared/utils/format";
import { cn } from "@/lib/utils";

/** 시안 12 열 폭. 맨 오른쪽 열은 고른 정렬의 값이다 */
export function consumerColumns(
  sort: ConsumerSort,
  keyword: string
): Array<PanelColumn<ConsumerListItem>> {
  return [
    {
      key: "nickname",
      header: "닉네임",
      width: 136,
      narrowWidth: 110,
      render: (row, isSelected) => (
        <b
          title={row.nickname}
          className={cn("font-semibold", isSelected && "text-sz-accent-600")}
        >
          <Highlight text={row.nickname} keyword={keyword} />
        </b>
      ),
    },
    {
      key: "contact",
      header: "이름 · 휴대폰",
      width: 166,
      narrowWidth: 150,
      render: (row) =>
        row.status === "WITHDRAWN" ? (
          <span className={TEXT_QUIET}>파기됨</span>
        ) : (
          <>
            {row.maskedName}{" "}
            <span className={TEXT_QUIET}>
              <Highlight
                text={row.maskedPhone}
                keyword={phoneKeyword(keyword)}
              />
            </span>
          </>
        ),
    },
    {
      key: "status",
      header: "상태",
      width: 74,
      narrowWidth: 70,
      render: (row) => <MemberStatusText status={consumerStatus(row.status)} />,
    },
    {
      key: "task",
      header: "처리할 일",
      render: (row) => <TaskCell row={row} />,
    },
    {
      key: "due",
      header: "기한",
      width: 78,
      render: (row) => <TaskDueCell row={row} />,
    },
    lastColumn(sort),
  ];
}

function lastColumn(sort: ConsumerSort): PanelColumn<ConsumerListItem> {
  const base = { key: "last", width: 108, align: "right" } as const;
  const isQuiet = (row: ConsumerListItem) => row.status === "WITHDRAWN";
  switch (sort) {
    case "RECENT_JOINED":
      return {
        ...base,
        header: "가입일",
        render: (row) => eventDate(row.joinedAt),
      };
    case "RECENT_ORDER":
      return {
        ...base,
        header: "최근 주문",
        render: (row) => eventDate(row.lastOrderAt),
      };
    case "CLAIM_COUNT_DESC":
      return {
        ...base,
        header: "반품·교환",
        render: (row) => (
          <AmountCell
            value={row.claimOrderCount}
            unit="건"
            isQuiet={isQuiet(row)}
          />
        ),
      };
    default:
      return {
        ...base,
        header: "누적 주문",
        render: (row) => (
          <AmountCell value={row.orderCount} unit="건" isQuiet={isQuiet(row)} />
        ),
      };
  }
}
