import {
  PanelRowName,
  type PanelColumn,
} from "@/common/components/Panel/PanelTable";
import type { AdminCreatorListItem } from "@/features/influencerMember/types";
import {
  ContactCell,
  MemberStatusText,
  TaskCell,
  TaskDueCell,
} from "@/features/memberShared/components/panel/memberCells";
import { eventDate } from "@/features/memberShared/utils/format";

/**
 * 시안 16 열 폭. 이름과 휴대폰은 서버가 목록에 아직 내리지 않아(AF-41) 업무 이메일을 보인다.
 * 맨 오른쪽은 고른 정렬의 값 — 지금 되는 정렬은 최근 가입 순뿐이라 가입일
 */
export const INFLUENCER_COLUMNS: Array<PanelColumn<AdminCreatorListItem>> = [
  {
    key: "showroomName",
    header: "쇼룸",
    width: 118,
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
    header: "업무 이메일",
    width: 164,
    render: (row) => (
      <ContactCell
        name={null}
        contact={row.businessEmail}
        isPurged={row.listStatus === "WITHDRAWN"}
      />
    ),
  },
  {
    key: "status",
    header: "상태",
    width: 74,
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
    width: 78,
    render: (row) => (
      <TaskDueCell status={row.listStatus} topTask={row.topTask} />
    ),
  },
  {
    key: "last",
    header: "가입일",
    width: 108,
    align: "right",
    render: (row) => eventDate(row.joinedAt),
  },
];
