import {
  PanelRowName,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import type { AdminBrandListItem } from "@/features/brandMember/types";
import {
  ContactCell,
  MemberStatusText,
  TaskCell,
  TaskDueCell,
} from "@/features/memberShared/components/panel/memberCells";
import { eventDate } from "@/features/memberShared/utils/format";

/** 시안 14 열 폭. 맨 오른쪽은 고른 정렬의 값 — 지금 되는 정렬은 최근 가입 순뿐이라 가입일 */
export const BRAND_COLUMNS: Array<PanelColumn<AdminBrandListItem>> = [
  {
    key: "brandName",
    header: "브랜드",
    width: 112,
    render: (row, isSelected) => (
      <div className="flex min-w-0">
        <PanelRowName name={row.brandName} isSelected={isSelected} />
      </div>
    ),
  },
  {
    key: "manager",
    header: "담당자",
    width: 158,
    render: (row) => (
      <ContactCell
        name={row.managerName}
        contact={row.managerContact}
        isPurged={row.listStatus === "WITHDRAWN"}
      />
    ),
  },
  {
    key: "status",
    header: "상태",
    width: 76,
    render: (row) => <MemberStatusText status={row.listStatus} />,
  },
  {
    key: "task",
    header: "확인할 일",
    render: (row) => <TaskCell status={row.listStatus} topTask={row.topTask} />,
  },
  {
    key: "due",
    header: "기한",
    width: 82,
    render: (row) => (
      <TaskDueCell status={row.listStatus} topTask={row.topTask} />
    ),
  },
  {
    key: "last",
    header: "가입일",
    width: 112,
    align: "right",
    render: (row) => eventDate(row.joinedAt),
  },
];
