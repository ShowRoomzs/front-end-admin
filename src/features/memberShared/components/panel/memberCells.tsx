import { DueText } from "@/common/components/Panel/DueText";
import { TEXT_FAINT, TEXT_QUIET } from "@/common/components/Panel/panelStyle";
import { Highlight } from "@/features/consumer/components/Highlight";
import type {
  MemberListStatus,
  MemberTodoRow,
} from "@/features/memberShared/types";
import { todoLabel } from "@/features/memberShared/utils/tasks";
import { cn } from "@/lib/utils";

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

/** 목록의 「처리할 일」 — 「상품 재검토 외 2건」 */
export function TaskCell({ row }: { row: MemberTodoRow }) {
  const { topTodo, otherTodoCount } = row;
  if (!topTodo) return <span className={TEXT_QUIET}>없음</span>;
  return (
    <>
      {todoLabel(topTodo)}
      {otherTodoCount > 0 && (
        <span className={TEXT_QUIET}> 외 {otherTodoCount}건</span>
      )}
    </>
  );
}

/** 기한이 없는 일은 비운다 */
export function TaskDueCell({ row }: { row: MemberTodoRow }) {
  return <DueText dueAt={row.topTodo?.dueAt} />;
}

/** 목록 맨 오른쪽의 수 — 탈퇴했거나 0이면 흐리게 */
export function AmountCell(props: {
  value: number;
  unit: string;
  isQuiet: boolean;
}) {
  const { value, unit, isQuiet } = props;
  const text = `${value.toLocaleString()}${unit}`;
  return (
    <span
      title={text}
      className={cn(isQuiet && TEXT_QUIET, value === 0 && TEXT_FAINT)}
    >
      {text}
    </span>
  );
}

/** 이름 + 연락처(회색) — 탈퇴하면 「파기됨」 */
export function ContactCell(props: {
  name: string | null;
  contact: string | null;
  isPurged: boolean;
  /** 번호로 찾았으면 맞은 숫자를 파랗게 */
  keyword?: string;
}) {
  const { name, contact, isPurged, keyword = "" } = props;
  if (isPurged) return <span className={TEXT_QUIET}>파기됨</span>;
  const text = [name, contact].filter(Boolean).join(" ");
  return (
    <span title={text}>
      {name}{" "}
      <span className={TEXT_QUIET}>
        <Highlight text={contact ?? ""} keyword={keyword} />
      </span>
    </span>
  );
}
