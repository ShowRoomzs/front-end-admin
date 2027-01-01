import { FOCUS_RING } from "@/common/components/Panel/panelStyle";
import { PanelLink } from "@/common/components/Panel/StatusBlocks";
import {
  READ_REASON_LABEL,
  THREAD_PAGE_PATH,
} from "@/features/thread/constants/params";
import type { ThreadView } from "@/features/thread/types";
import { formatMonthDayTime } from "@/features/thread/utils/format";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/* 운영팀 채널 · 이슈의 오른쪽 칸(시안 `.is`) */

export function SideBody(props: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-4">
      {props.children}
    </div>
  );
}

const PLAIN_LINK = `rounded-[4px] underline-offset-[3px] hover:underline ${FOCUS_RING}`;

/** 17px 제목 — `to`를 주면 상세로 가는 링크 */
export function SideTitle(props: { to?: string | null; children: ReactNode }) {
  const { to, children } = props;
  return (
    <h2 className="mb-2 break-keep text-[17px] font-semibold leading-[27px] text-sz-n-900 [overflow-wrap:anywhere]">
      {to ? (
        <Link to={to} className={PLAIN_LINK}>
          {children}{" "}
          <span className="text-[13px] font-normal text-sz-n-600">↗</span>
        </Link>
      ) : (
        children
      )}
    </h2>
  );
}

export function SideSection(props: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-sz-n-200 pt-[18px]">
      <h3 className="mb-2 text-[14px] font-semibold leading-[22px] text-sz-n-900">
        {props.title}
      </h3>
      {props.children}
    </section>
  );
}

/** 이름 ↗ 아래에 회색 한 줄 */
export function SideWork(props: {
  title: string;
  to: string;
  note: ReactNode;
}) {
  const { title, to, note } = props;
  return (
    <li className="border-b border-sz-n-100 py-2 text-[14px] leading-[22px] first:pt-1 last:border-b-0 last:pb-0">
      <Link
        to={to}
        className={`text-[14px] leading-[22px] text-sz-n-900 ${PLAIN_LINK}`}
      >
        {title} <span className="text-[12px] text-sz-n-600">↗</span>
      </Link>
      <p className="text-[13px] leading-[21px] tabular-nums text-sz-n-600">
        {note}
      </p>
    </li>
  );
}

/** 가운데 칸의 이름 줄(46px) — 오른쪽 끝에 버튼 하나 */
export function PaneHead(props: {
  title: string;
  note?: string;
  children?: ReactNode;
}) {
  const { title, note, children } = props;
  return (
    <div className="flex h-[46px] shrink-0 items-center gap-2 border-b border-sz-n-200 px-6">
      <h2 className="truncate text-[16px] font-semibold text-sz-n-900">
        {title}
      </h2>
      {note && (
        <span className="shrink-0 text-[13px] text-sz-n-600">{note}</span>
      )}
      {children && <span className="ml-auto shrink-0">{children}</span>}
    </div>
  );
}

/** 상세 링크와 그 회원의 운영팀 채널 링크 */
export function MemberLinks(props: {
  name: string;
  path: string;
  /** 그 회원의 운영팀 채널 — 없으면 링크를 그리지 않는다 */
  channelId: number | null;
}) {
  const { name, path, channelId } = props;
  return (
    <span className="flex flex-wrap gap-x-4">
      <PanelLink to={path}>{name}</PanelLink>
      {channelId !== null && (
        <PanelLink to={`${THREAD_PAGE_PATH}?threadId=${channelId}`}>
          운영팀 채널
        </PanelLink>
      )}
    </span>
  );
}

/** 「스레드를 본 기록」 — 시각 · 운영자 · 사유 */
export function ViewLogs(props: { logs: Array<ThreadView> }) {
  if (props.logs.length === 0) return null;
  return (
    <SideSection title="스레드를 본 기록">
      <ul>
        {props.logs.map((log) => (
          <li
            key={`${log.viewedAt}-${log.operatorName}`}
            className="flex gap-3 py-1 text-[13px] leading-5 tabular-nums text-sz-n-900"
          >
            <span className="shrink-0">{formatMonthDayTime(log.viewedAt)}</span>
            <span className="shrink-0">{log.operatorName}</span>
            <span className="ml-auto break-keep text-right">
              {READ_REASON_LABEL[log.reason] ?? log.reasonLabel}
            </span>
          </li>
        ))}
      </ul>
    </SideSection>
  );
}
