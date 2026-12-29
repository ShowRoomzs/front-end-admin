import { DueText } from "@/common/components/Panel/DueText";
import { TEXT_FAINT, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import type {
  MemberListStatus,
  MemberTopTask,
} from "@/features/memberShared/types";

/*
  회원 목록 표의 공통 칸(시안 12 · 14 · 16) — 상태는 배지 없이 글자로, 활성 · 탈퇴 · 없음은 회색.
*/

const MEMBER_STATUS_TEXT: Record<MemberListStatus, string> = {
  ACTIVE: "활성",
  SUSPENDED: "정지",
  WITHDRAWAL_PENDING: "탈퇴 대기",
  WITHDRAWN: "탈퇴",
};

const isQuiet = (status: MemberListStatus) =>
  status === "ACTIVE" || status === "WITHDRAWN";

/** 정지 · 탈퇴 대기는 요약 머리에서 진하게, 상세 제목줄에서 파랗게 */
export function MemberStatusText(props: {
  status: MemberListStatus;
  isStrong?: boolean;
  isTitle?: boolean;
}) {
  const { status, isStrong = false, isTitle = false } = props;
  return (
    <span
      className={
        isQuiet(status)
          ? TEXT_QUIET
          : isTitle
            ? "font-semibold text-sz-accent-600"
            : isStrong
              ? "font-semibold text-sz-n-900"
              : undefined
      }
    >
      {MEMBER_STATUS_TEXT[status]}
    </span>
  );
}

interface TaskRow {
  status: MemberListStatus;
  topTask: MemberTopTask | null | undefined;
}

/** 서버가 할 일을 내리기 전에는 탈퇴 승인만 상태로 알 수 있다 */
export function TaskCell({ status, topTask }: TaskRow) {
  if (topTask) {
    return (
      <>
        {topTask.label}
        {topTask.otherCount > 0 && (
          <span className={TEXT_QUIET}> 외 {topTask.otherCount}건</span>
        )}
      </>
    );
  }
  if (status === "WITHDRAWN" || topTask === null) {
    return <span className={TEXT_QUIET}>없음</span>;
  }
  if (status === "WITHDRAWAL_PENDING") return <>탈퇴 승인</>;
  return <span className={TEXT_FAINT}>준비 중</span>;
}

/** 기한이 없는 일은 비운다 */
export function TaskDueCell({ status, topTask }: TaskRow) {
  if (topTask?.dueAt) return <DueText dueAt={topTask.dueAt} />;
  return topTask === undefined && status === "WITHDRAWAL_PENDING" ? (
    <span className={TEXT_FAINT}>준비 중</span>
  ) : null;
}

/** 이름 + 연락처(회색) — 탈퇴하면 「파기됨」 */
export function ContactCell(props: {
  name: string | null;
  contact: string | null;
  isPurged: boolean;
}) {
  const { name, contact, isPurged } = props;
  if (isPurged) return <span className={TEXT_QUIET}>파기됨</span>;
  const text = [name, contact].filter(Boolean).join(" ");
  return (
    <span title={text}>
      {name} <span className={TEXT_QUIET}>{contact}</span>
    </span>
  );
}
