import type { PanelColumn } from "@/common/components/Panel/PanelTable";
import { TEXT_FAINT, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { Highlight } from "@/features/consumer/components/Highlight";
import type {
  ConsumerListItem,
  ConsumerSort,
} from "@/features/consumer/types/consumer";
import { consumerStatus, phoneKeyword } from "@/features/consumer/utils/view";
import {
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
      render: (row) => <MemberStatusText status={consumerStatus(row.status)} />,
    },
    {
      key: "task",
      header: "확인할 일",
      render: (row) => (
        <TaskCell status={consumerStatus(row.status)} topTask={row.topTask} />
      ),
    },
    {
      key: "due",
      header: "기한",
      width: 78,
      render: (row) => (
        <TaskDueCell
          status={consumerStatus(row.status)}
          topTask={row.topTask}
        />
      ),
    },
    sort === "RECENT_JOINED"
      ? {
          key: "joinedAt",
          header: "가입일",
          width: 108,
          align: "right",
          render: (row) => eventDate(row.joinedAt),
        }
      : {
          key: "orderCount",
          header: "누적 주문",
          width: 108,
          align: "right",
          render: (row) => (
            <span
              className={cn(
                row.status === "WITHDRAWN" && TEXT_QUIET,
                row.orderCount === 0 && TEXT_FAINT
              )}
            >
              {row.orderCount.toLocaleString()}건
            </span>
          ),
        },
  ];
}
