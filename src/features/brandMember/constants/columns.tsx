import {
  PanelRowName,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import type { AdminBrandListItem } from "@/features/brandMember/types";
import {
  AmountCell,
  ContactCell,
  MemberStatusText,
  TaskCell,
  TaskDueCell,
} from "@/features/memberShared/components/panel/memberCells";
import type { MemberListSort } from "@/features/memberShared/types";
import { eventDate } from "@/features/memberShared/utils/format";

/** 시안 14 열 폭. 맨 오른쪽은 고른 정렬의 값 — 지금 되는 정렬은 최근 가입 순뿐이라 가입일 */
const baseColumns = (
  keyword: string
): Array<PanelColumn<AdminBrandListItem>> => [
  {
    key: "brandName",
    header: "브랜드",
    width: 112,
    narrowWidth: 96,
    render: (row, isSelected) => (
      <div className="flex min-w-0">
        <PanelRowName name={row.brandName} isSelected={isSelected} />
      </div>
    ),
  },
  {
    key: "manager",
    header: "담당자",
    width: 184,
    narrowWidth: 160,
    render: (row) => (
      <ContactCell
        name={row.managerName}
        contact={row.managerContact}
        keyword={keyword}
        isPurged={row.listStatus === "WITHDRAWN"}
      />
    ),
  },
  {
    key: "status",
    header: "상태",
    width: 76,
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
    width: 82,
    render: (row) => <TaskDueCell row={row} />,
  },
];

/** 맨 오른쪽 칸은 정렬한 값을 보인다 */
function lastColumn(sort: MemberListSort): PanelColumn<AdminBrandListItem> {
  const base = { key: "last", width: 114, align: "right" } as const;
  const isQuiet = (row: AdminBrandListItem) => row.listStatus === "WITHDRAWN";
  switch (sort) {
    case "UNSETTLED_AMOUNT":
      return {
        ...base,
        header: "미정산액",
        render: (row) => (
          <AmountCell
            value={row.unsettledAmount}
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

export const brandColumns = (sort: MemberListSort, keyword: string) => [
  ...baseColumns(keyword),
  lastColumn(sort),
];
