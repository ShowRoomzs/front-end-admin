import { PanelSection } from "@/common/components/Panel/PanelSide";
import {
  LINK_CLASS,
  TEXT_FAINT,
  TEXT_OVER,
} from "@/common/components/Panel/panelStyle";
import { formatDue, formatDueDay } from "@/common/utils/dueText";
import { parseServerDateTime } from "@/common/utils/formatDate";
import { Link } from "react-router-dom";

/** 「운영팀이 할 일」 · 「브랜드가 할 일」 한 줄 */
export interface MemberTask {
  key: string;
  label: string;
  /** 처리하는 화면. 비우면 이 화면에서 처리하는 일(탈퇴 승인)이라 글자로만 적는다 */
  to?: string;
  /** 기한이 있으면 건수 대신 기한을 적는다 */
  dueAt?: string | null;
  count: number;
}

export interface MemberTasks {
  operator: Array<MemberTask>;
  counterpart: Array<MemberTask>;
}

/** 시안 `.td0` — 요약 30px · 상세의 넓은 자리 31px */
export function MemberTaskList(props: {
  tasks: Array<MemberTask>;
  isWide?: boolean;
}) {
  const { tasks, isWide = false } = props;

  return (
    <ul className="text-[13px]">
      {tasks.map((task) => {
        const due = task.dueAt ? formatDue(task.dueAt) : null;
        return (
          <li
            key={task.key}
            className={`flex items-center justify-between gap-3 ${isWide ? "h-[31px]" : "h-[30px]"}`}
          >
            {task.to ? (
              <Link to={task.to} className={`${LINK_CLASS} min-w-0 truncate`}>
                {task.label} ↗
              </Link>
            ) : (
              <span className="min-w-0 truncate">{task.label}</span>
            )}
            {due ? (
              <span
                className={`shrink-0 tabular-nums ${due.isOver ? TEXT_OVER : "text-sz-n-700"}`}
              >
                {due.text}
              </span>
            ) : (
              <b className="shrink-0 font-semibold tabular-nums">
                {task.count.toLocaleString()}건
              </b>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 요약의 할 일 섹션 — 0건이면 제목도 없다 */
export function MemberTaskSection(props: {
  title: string;
  tasks: Array<MemberTask>;
}) {
  if (props.tasks.length === 0) return null;
  return (
    <PanelSection title={props.title}>
      <MemberTaskList tasks={props.tasks} />
    </PanelSection>
  );
}

/** 상세 「확인할 일」 자리 — 두 열. `note`는 서버가 아직 세지 못하는 할 일 안내 */
export function MemberTaskPane(props: {
  tasks: MemberTasks;
  counterpartTitle: string;
  note?: string;
}) {
  const { tasks, counterpartTitle, note } = props;
  const columns = [
    { title: "운영팀이 할 일", items: tasks.operator },
    { title: counterpartTitle, items: tasks.counterpart },
  ];

  return (
    <>
      <div className="grid grid-cols-2">
        {columns.map((column) => (
          <div key={column.title} className="min-w-0 px-5 py-3">
            {column.items.length > 0 && (
              <>
                <h3 className="mb-1 text-[13px] font-semibold leading-6">
                  {column.title}
                </h3>
                <MemberTaskList tasks={column.items} isWide />
              </>
            )}
          </div>
        ))}
      </div>
      {note && (
        <p className="mt-auto px-5 pb-3 text-[12px] leading-5 text-sz-n-600">
          {note}
        </p>
      )}
    </>
  );
}

/** 승인 기한 — 「08.18 화요일까지」, 지나면 「08.12 · 2일 지남」, 서버가 주지 않으면 「준비 중」 */
export function DueDayText(props: { dueAt: string | null | undefined }) {
  const { dueAt } = props;
  if (!dueAt) return <span className={TEXT_FAINT}>준비 중</span>;
  const due = formatDue(dueAt);
  if (!due.isOver) return <>{formatDueDay(dueAt)}</>;
  return (
    <>
      {parseServerDateTime(dueAt).format("MM.DD")} ·{" "}
      <span className={TEXT_OVER}>{due.text}</span>
    </>
  );
}
