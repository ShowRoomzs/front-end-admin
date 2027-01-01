import { DueLabel, DueText } from "@/common/components/Panel/DueText";
import { PanelSection } from "@/common/components/Panel/PanelSide";
import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { useFormatDue } from "@/common/hooks/useDue";
import { Link } from "react-router-dom";

/** 「처리할 일」 · 「브랜드가 할 일」 한 줄 */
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
      {tasks.map((task) => (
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
          {task.dueAt ? (
            <DueText dueAt={task.dueAt} className="shrink-0 text-sz-n-700" />
          ) : (
            <b className="shrink-0 font-semibold tabular-nums">
              {task.count.toLocaleString()}건
            </b>
          )}
        </li>
      ))}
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

/** 상세 「처리할 일」 자리 — 두 열 */
export function MemberTaskPane(props: {
  tasks: MemberTasks;
  counterpartTitle: string;
}) {
  const { tasks, counterpartTitle } = props;
  // 할 일이 한쪽뿐이면 위 숫자와 같은 말이라 제목을 적지 않는다
  const hasBoth = tasks.operator.length > 0 && tasks.counterpart.length > 0;
  const columns = [
    { title: "처리할 일", items: tasks.operator },
    { title: counterpartTitle, items: tasks.counterpart },
  ];

  return (
    <>
      <div className="grid grid-cols-2">
        {columns.map((column) => (
          <div key={column.title} className="min-w-0 px-5 py-3">
            {column.items.length > 0 && (
              <>
                {(hasBoth || column.title === counterpartTitle) && (
                  <h3 className="mb-1 text-[13px] font-semibold leading-6">
                    {column.title}
                  </h3>
                )}
                <MemberTaskList tasks={column.items} isWide />
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/** 승인 기한 — 「08.18까지」, 지나면 「08.12까지 · 2일 지남」 */
export function ApprovalDue(props: {
  dueAt: string;
  /** 창의 회색 칸 — 색과 굵기 없이 글자만 */
  isPlain?: boolean;
}) {
  const due = useFormatDue()(props.dueAt);
  const text = due.tone === "over" ? `${due.date}까지 · ${due.text}` : due.text;
  return props.isPlain ? <>{text}</> : <DueLabel due={{ ...due, text }} />;
}
