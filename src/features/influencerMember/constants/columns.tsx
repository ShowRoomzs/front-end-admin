import {
  PanelRowName,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import type { AdminCreatorListItem } from "@/features/influencerMember/types";
import {
  ContactCell,
  MemberStatusText,
  AmountCell,
  TaskCell,
  TaskDueCell,
} from "@/features/memberShared/components/panel/memberCells";
import type { MemberListSort } from "@/features/memberShared/types";
import { eventDate } from "@/features/memberShared/utils/format";

/** 시안 16 열 폭 */
const baseColumns = (
  keyword: string
): Array<PanelColumn<AdminCreatorListItem>> => [
  {
    key: "showroomName",
    header: "쇼룸",
    width: 118,
    narrowWidth: 100,
    render: (row, isSelected) => (
      <div className="flex min-w-0">
        <PanelRowName
          name={row.showroomName ?? row.memberNo}
          isSelected={isSelected}
        />
      </div>
    ),
  },
  {
    key: "contact",
    header: "이름 · 연락처",
    width: 164,
    narrowWidth: 158,
    render: (row) => (
      <ContactCell
        name={row.name}
        contact={row.phone}
        keyword={keyword}
        isPurged={row.listStatus === "WITHDRAWN"}
      />
    ),
  },
  {
    key: "status",
    header: "상태",
    width: 74,
    narrowWidth: 70,
    render: (row) => <MemberStatusText status={row.listStatus} />,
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
];

/** 맨 오른쪽 칸은 정렬한 값을 보인다 */
function lastColumn(sort: MemberListSort): PanelColumn<AdminCreatorListItem> {
  const base = { key: "last", width: 114, align: "right" } as const;
  const isQuiet = (row: AdminCreatorListItem) => row.listStatus === "WITHDRAWN";
  switch (sort) {
    case "UNSETTLED_AMOUNT":
      return {
        ...base,
        header: "지급 전 리워드",
        render: (row) => (
          <AmountCell
            value={row.rewardInProgressAmount}
            unit="원"
            isQuiet={isQuiet(row)}
          />
        ),
      };
    case "LEAST_RECENT_LOGIN":
      return {
        ...base,
        header: "최근 접속",
        render: (row) => eventDate(row.lastLoginAt),
      };
    case "RECENT_JOINED":
      return {
        ...base,
        header: "가입일",
        render: (row) => eventDate(row.joinedAt),
      };
    default:
      return {
        ...base,
        narrowWidth: 102,
        header: "판매 중인 공구",
        render: (row) => (
          <AmountCell
            value={row.ongoingGroupBuyCount}
            unit="건"
            isQuiet={isQuiet(row)}
          />
        ),
      };
  }
}

export const influencerColumns = (sort: MemberListSort, keyword: string) => [
  ...baseColumns(keyword),
  lastColumn(sort),
];
